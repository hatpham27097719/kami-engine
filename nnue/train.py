#!/usr/bin/env python3
"""Huan luyen mang Kami NNUE tu du lieu kami_gen (CPU, PyTorch).
  python3 nnue/train.py --data "data/**/*.bin" --out out --minutes 120
Ket qua trong --out: nnue.bin (ban tot nhat theo val loss, da luong tu hoa), ckpt.pt (de chay tiep bang --init), train_log.txt.
Mang: 1260 -> [EmbeddingBag 256] x2 goc nhin -> CReLU -> 512 -> 32 -> CReLU -> 1 ; dau ra * K = centipawn.
"""
import argparse, math, os, queue, sys, threading, time
import numpy as np
import torch
import torch.nn as nn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import data as D
import nnue_ref as R

H = R.NN_H
W_FT, W_L1 = 2.0, 1.98          # gioi han trong so (de luong tu hoa int16/int8 khong tran)

class KamiNet(nn.Module):
    def __init__(self, h=H):
        super().__init__()
        self.ft = nn.EmbeddingBag(R.NN_IN + 1, h, mode="sum", padding_idx=R.NN_IN)
        self.ftb = nn.Parameter(torch.full((h,), 0.3))
        self.l1 = nn.Linear(2 * h, R.NN_L1)
        self.l2 = nn.Linear(R.NN_L1, 1)
        with torch.no_grad():
            nn.init.normal_(self.ft.weight, 0.0, 0.05)
            self.ft.weight[R.NN_IN].zero_()
            nn.init.normal_(self.l1.weight, 0.0, 0.05); nn.init.constant_(self.l1.bias, 0.3)
            nn.init.normal_(self.l2.weight, 0.0, 0.2); nn.init.zeros_(self.l2.bias)

    def forward(self, fs, fo):
        a = torch.clamp(self.ft(fs) + self.ftb, 0.0, 1.0)
        b = torch.clamp(self.ft(fo) + self.ftb, 0.0, 1.0)
        z = torch.clamp(self.l1(torch.cat([a, b], dim=1)), 0.0, 1.0)
        return self.l2(z).squeeze(1)

    @torch.no_grad()
    def clip(self):
        self.ft.weight.clamp_(-W_FT, W_FT); self.ft.weight[R.NN_IN].zero_()
        self.ftb.clamp_(-W_FT, W_FT)
        self.l1.weight.clamp_(-W_L1, W_L1)
        self.l2.weight.clamp_(-8.0, 8.0)

def export_q(model, K, qfmt=2):
    g = lambda t: t.detach().cpu().numpy().astype(np.float64)
    f = R.quantize2 if qfmt == 2 else R.quantize          # v2 mac dinh: luong tu hoa min hon, cung toc do
    return f(g(model.ft.weight)[:R.NN_IN], g(model.ftb), g(model.l1.weight), g(model.l1.bias),
             g(model.l2.weight)[0], float(model.l2.bias.item()), K)

def int_eval_batch(q, fs, fo):
    """Tinh diem nguyen (cp, goc nhin ben dang di) cho lo dac trung, dung dung so hoc cua C++ (v1 va v2)."""
    q = R.unify(q)
    h = q["H"]; sh = q["ft_shift"]; half = (1 << (sh - 1)) if sh else 0
    ftw = np.vstack([q["ftw"].astype(np.int64), np.zeros((1, h), np.int64)])
    m1 = q["m1"].astype(np.int64); c1 = q["c1"].astype(np.int64); w2u = q["w2u"].astype(np.int64)
    res = []; over = 0
    for i in range(0, len(fs), 512):
        s = q["ftb"].astype(np.int64) + ftw[fs[i:i + 512]].sum(1)
        o = q["ftb"].astype(np.int64) + ftw[fo[i:i + 512]].sum(1)
        over += int(((np.abs(s) > 32767) | (np.abs(o) > 32767)).sum())
        s = ((s + 32768) % 65536 - 32768); o = ((o + 32768) % 65536 - 32768)
        a = np.clip((np.concatenate([s, o], 1) + half) >> sh, 0, R.QA)
        t = a @ q["w1t"].astype(np.int64)
        z = np.clip((t * m1 + c1) >> R.SH, 0, R.QA)
        out = int(q["b2u"]) + (z * w2u).sum(1)
        x = out * q["out_scale"]
        cp = np.abs(x) // (R.QA * R.W2S) * np.where(x >= 0, 1, -1)
        res.append(np.clip(cp, -R.CLAMP, R.CLAMP))
    return np.concatenate(res), over

def fit_k(score, res, rng):
    """K (cp) toi uu de sigmoid(diem/K) du doan ket qua van tot nhat (cross-entropy)."""
    idx = rng.choice(len(score), min(len(score), 400000), replace=False)
    s = score[idx].astype(np.float64); y = (res[idx].astype(np.float64) + 1) / 2
    best = None
    for K in range(150, 1001, 25):
        p = 1 / (1 + np.exp(-s / K)); p = np.clip(p, 1e-6, 1 - 1e-6)
        l = -(y * np.log(p) + (1 - y) * np.log(1 - p)).mean()
        if best is None or l < best[0]: best = (l, K)
    return best[1]

def batches(nib, score, stm, res, idx, bs, K, lam):
    for i in range(0, len(idx) - bs + 1, bs):
        j = np.sort(idx[i:i + bs])
        fs, fo = D.features(nib[j], stm[j])
        t = lam / (1 + np.exp(-score[j].astype(np.float32) / K)) + (1 - lam) * (res[j].astype(np.float32) + 1) / 2
        yield torch.from_numpy(fs), torch.from_numpy(fo), torch.from_numpy(t.astype(np.float32))

def prefetch(gen, n=4):
    q = queue.Queue(n)
    def work():
        for b in gen: q.put(b)
        q.put(None)
    threading.Thread(target=work, daemon=True).start()
    while True:
        b = q.get()
        if b is None: return
        yield b

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", nargs="+", required=True); ap.add_argument("--out", default="out")
    ap.add_argument("--init", default=""); ap.add_argument("--epochs", type=int, default=30)
    ap.add_argument("--minutes", type=float, default=0, help="gioi han thoi gian (0 = khong)")
    ap.add_argument("--bs", type=int, default=16384); ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--lam", type=float, default=0.75, help="ti le diem search trong nhan (phan con lai la ket qua van)")
    ap.add_argument("--K", type=int, default=0, help="0 = tu do"); ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--val", type=float, default=0.02); ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--qfmt", type=int, default=2, choices=[1, 2], help="dinh dang file mang xuat ra (2 = luong tu hoa min hon, mac dinh)")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    log = open(os.path.join(a.out, "train_log.txt"), "a")
    def P(*x):
        s = " ".join(str(i) for i in x); print(s, flush=True); log.write(s + "\n"); log.flush()
    torch.set_num_threads(os.cpu_count() or 1); torch.manual_seed(a.seed)
    rng = np.random.RandomState(a.seed)
    nib, score, stm, res = D.load_files(a.data)
    if a.limit: nib, score, stm, res = nib[:a.limit], score[:a.limit], stm[:a.limit], res[:a.limit]
    n = len(score); P("so vi tri:", n)
    K = a.K or fit_k(score, res, rng); P("K (cp) =", K)
    perm = rng.permutation(n); nv = max(1000, int(n * a.val)) if n > 5000 else max(1, n // 10)
    vidx, tidx = np.sort(perm[:nv]), perm[nv:]
    P("huan luyen:", len(tidx), "kiem tra:", len(vidx))
    model = KamiNet()
    if a.init and os.path.exists(a.init):
        model.load_state_dict(torch.load(a.init, map_location="cpu")); P("tiep tuc tu", a.init)
    opt = torch.optim.Adam(model.parameters(), lr=a.lr)
    spe = max(1, len(tidx) // a.bs); total = a.epochs * spe
    t0 = time.time()
    # val tensors
    vf = D.features(nib[vidx], stm[vidx])
    vt = (a.lam / (1 + np.exp(-score[vidx].astype(np.float32) / K)) + (1 - a.lam) * (res[vidx].astype(np.float32) + 1) / 2).astype(np.float32)
    vfs, vfo, vtt = torch.from_numpy(vf[0]), torch.from_numpy(vf[1]), torch.from_numpy(vt)
    base = float(((torch.sigmoid(torch.from_numpy(score[vidx].astype(np.float32) / K)) - vtt) ** 2).mean())
    P("moc: loss neu chi dung diem search (khong hoc) = %.5f" % base)
    def val_loss():
        model.eval(); tot = 0.0
        with torch.no_grad():
            for i in range(0, len(vtt), 8192):
                p = torch.sigmoid(model(vfs[i:i + 8192], vfo[i:i + 8192])); tot += float(((p - vtt[i:i + 8192]) ** 2).sum())
        model.train(); return tot / len(vtt)
    best = 1e9; step = 0; done = False
    for ep in range(a.epochs):
        tl = 0.0; tn = 0
        idx = rng.permutation(tidx)
        for fs, fo, t in prefetch(batches(nib, score, stm, res, idx, a.bs, K, a.lam)):
            prog = max(step / total, (time.time() - t0) / (a.minutes * 60) if a.minutes else 0)
            if prog >= 1: done = True; break
            lr = a.lr * (0.01 + 0.99 * 0.5 * (1 + math.cos(math.pi * prog)))
            for g in opt.param_groups: g["lr"] = lr
            loss = ((torch.sigmoid(model(fs, fo)) - t) ** 2).mean()
            opt.zero_grad(set_to_none=True); loss.backward(); opt.step(); model.clip()
            tl += float(loss) * len(t); tn += len(t); step += 1
        vl = val_loss()
        P("epoch %d  train %.5f  val %.5f  lr %.2e  %.0f phut" % (ep + 1, tl / max(tn, 1), vl, lr if tn else 0, (time.time() - t0) / 60))
        if vl < best:
            best = vl; R.write_bin(export_q(model, K, a.qfmt), os.path.join(a.out, "nnue.bin"))
            torch.save(model.state_dict(), os.path.join(a.out, "ckpt.pt"))
        if done: break
    # kiem tra luong tu hoa tren tap val
    q = R.read_bin(os.path.join(a.out, "nnue.bin"))
    m = min(len(vidx), 20000)
    cp_q, over = int_eval_batch(q, vf[0][:m], vf[1][:m])
    model.load_state_dict(torch.load(os.path.join(a.out, "ckpt.pt"), map_location="cpu")); model.eval()
    with torch.no_grad(): cp_f = (model(vfs[:m], vfo[:m]) * K).clamp(-R.CLAMP, R.CLAMP).numpy()
    ql = float(((1 / (1 + np.exp(-cp_q / K)) - vt[:m]) ** 2).mean())
    P("luong tu hoa: sai lech trung binh %.1f cp (float vs int), loss int %.5f, so lan accumulator vuot int16: %d" % (np.abs(cp_q - cp_f).mean(), ql, over))
    if over: P("CANH BAO: accumulator vuot int16 -> giam W_FT hoac tang lam/epochs roi huan luyen lai")
    P("XONG. val tot nhat %.5f (moc %.5f). File: %s" % (best, base, os.path.join(a.out, "nnue.bin")))

if __name__ == "__main__":
    main()
