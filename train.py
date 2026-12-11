#!/usr/bin/env python3
# train.py - huan luyen NNUE cho Co Tuong Kami bang numpy + scipy (CPU, khong can GPU / PyTorch).
# dung: python3 train.py --data d1.bin d2.bin --out kami.nnue --epochs 20 [--hidden 128] [--init kami.nnue]
# Ban ghi 94 byte do datagen sinh ra: board[90], stm, res, score(int16).
import argparse, sys, time, struct, os
import numpy as np
import scipy.sparse as sp

NF = 1260           # 2 mau (ta/dich) x 7 loai quan x 90 o
L1, L2 = 32, 32
SC = 400.0          # diem engine = dau ra mang * SC
REC = np.dtype([('b', 'u1', 90), ('stm', 'u1'), ('res', 'i1'), ('sc', '<i2')])
CH2T = np.zeros(256, np.int8); CH2C = np.zeros(256, np.int8)
for i, ch in enumerate('RNBAKCP'):
    CH2T[ord(ch)] = i + 1; CH2C[ord(ch)] = 0
for i, ch in enumerate('rnbakcp'):
    CH2T[ord(ch)] = i + 1; CH2C[ord(ch)] = 1

def feats(boards, persp):
    """boards (N,90) uint8 ky tu; persp (N,) 0/1 -> (N,32) int16, o trong = NF"""
    t = CH2T[boards]; c = CH2C[boards]
    P = persp[:, None].astype(np.int8)
    rel = (c != P).astype(np.int16)
    sq = np.arange(90, dtype=np.int16)[None, :]
    sqp = np.where(P == 0, sq, 89 - sq)
    f = (rel * 7 + (t.astype(np.int16) - 1)) * 90 + sqp
    f = np.where(t == 0, NF, f).astype(np.int16)
    f.sort(axis=1)
    return f[:, :32]

def load(paths, limit=None):
    arrs = []
    for p in paths:
        n = os.path.getsize(p) // REC.itemsize
        arrs.append(np.fromfile(p, dtype=REC, count=n))
    a = np.concatenate(arrs)
    # bo trung (cung the + cung ben di)
    key = np.ascontiguousarray(a['b']).view(np.dtype((np.void, 90))).ravel()
    key = np.char.add(key.view('S90'), a['stm'].astype('S1'))   # the co + ben di
    _, ix = np.unique(key, return_index=True)
    a = a[np.sort(ix)]
    if limit: a = a[:limit]
    return a

def fit_K(sc, res):
    y = (res.astype(np.float64) + 1) / 2
    best = None
    for K in range(80, 1200, 20):
        p = 1 / (1 + np.exp(-sc / K)); p = np.clip(p, 1e-6, 1 - 1e-6)
        l = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
        if best is None or l < best[0]: best = (l, K)
    return best[1], best[0]

class Net:
    def __init__(self, H, rng):
        self.H = H
        s = lambda *sh, k=1.0: (rng.standard_normal(sh) * k).astype(np.float32)
        self.p = {
            'W0': s(NF, H, k=0.05), 'b0': np.full(H, 0.1, np.float32),
            'W1': s(2 * H, L1, k=1 / np.sqrt(2 * H)), 'b1': np.full(L1, 0.1, np.float32),
            'W2': s(L1, L2, k=1 / np.sqrt(L1)), 'b2': np.full(L2, 0.1, np.float32),
            'W3': s(L2, 1, k=1 / np.sqrt(L2)), 'b3': np.zeros(1, np.float32)}
    def forward(self, Xs, Xo, cache=False):
        p = self.p
        a = np.concatenate([Xs.dot(p['W0']) + p['b0'], Xo.dot(p['W0']) + p['b0']], axis=1)
        h0 = np.clip(a, 0, 1)
        z1 = h0 @ p['W1'] + p['b1']; h1 = np.clip(z1, 0, 1)
        z2 = h1 @ p['W2'] + p['b2']; h2 = np.clip(z2, 0, 1)
        o = (h2 @ p['W3'] + p['b3'])[:, 0]
        if cache: return o, (a, h0, z1, h1, z2, h2)
        return o
    def backward(self, Xs, Xo, c, dO):
        p = self.p; a, h0, z1, h1, z2, h2 = c; g = {}
        dO = dO[:, None].astype(np.float32)
        g['W3'] = h2.T @ dO; g['b3'] = dO.sum(0)
        d2 = (dO @ p['W3'].T) * ((z2 > 0) & (z2 < 1))
        g['W2'] = h1.T @ d2; g['b2'] = d2.sum(0)
        d1 = (d2 @ p['W2'].T) * ((z1 > 0) & (z1 < 1))
        g['W1'] = h0.T @ d1; g['b1'] = d1.sum(0)
        d0 = (d1 @ p['W1'].T) * ((a > 0) & (a < 1))
        H = self.H
        g['W0'] = Xs.T.dot(d0[:, :H]) + Xo.T.dot(d0[:, H:])
        g['b0'] = d0[:, :H].sum(0) + d0[:, H:].sum(0)
        return g

def to_csr(F):
    B = F.shape[0]; m = F < NF
    rows = np.repeat(np.arange(B, dtype=np.int32), 32)[m.ravel()]
    cols = F.ravel()[m.ravel()].astype(np.int32)
    return sp.csr_matrix((np.ones(len(rows), np.float32), (rows, cols)), shape=(B, NF))

def save(net, K, path):
    H = net.H
    with open(path, 'wb') as f:
        f.write(b'KNN1'); f.write(struct.pack('<iiiiff', NF, H, L1, L2, float(K), SC))
        for k in ['W0', 'b0', 'W1', 'b1', 'W2', 'b2', 'W3', 'b3']:
            f.write(np.ascontiguousarray(net.p[k], dtype='<f4').tobytes())

def load_net(path):
    with open(path, 'rb') as f:
        assert f.read(4) == b'KNN1'
        nf, H, l1, l2, K, sc = struct.unpack('<iiiiff', f.read(24))
        net = Net(H, np.random.default_rng(0))
        shp = {'W0': (NF, H), 'b0': (H,), 'W1': (2 * H, L1), 'b1': (L1,), 'W2': (L1, L2), 'b2': (L2,), 'W3': (L2, 1), 'b3': (1,)}
        for k in ['W0', 'b0', 'W1', 'b1', 'W2', 'b2', 'W3', 'b3']:
            n = int(np.prod(shp[k])); net.p[k] = np.frombuffer(f.read(4 * n), dtype='<f4').reshape(shp[k]).copy()
    return net, K

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', nargs='+', required=True); ap.add_argument('--out', default='kami.nnue')
    ap.add_argument('--hidden', type=int, default=128); ap.add_argument('--epochs', type=int, default=10)
    ap.add_argument('--batch', type=int, default=8192); ap.add_argument('--lr', type=float, default=2e-3)
    ap.add_argument('--lam', type=float, default=0.7, help='ti trong nhan = diem tim kiem (con lai = ket qua van)')
    ap.add_argument('--init', default=None); ap.add_argument('--limit', type=int, default=None)
    ap.add_argument('--val', type=float, default=0.02); ap.add_argument('--seed', type=int, default=1)
    a = ap.parse_args()
    rng = np.random.default_rng(a.seed)
    d = load(a.data, a.limit); N = len(d); print('ban ghi (sau bo trung):', N, flush=True)
    perm = rng.permutation(N); d = d[perm]
    sc = d['sc'].astype(np.float32); res = d['res'].astype(np.float32); stm = d['stm']
    K, l0 = fit_K(sc.astype(np.float64), res); print('K=%d  (BCE(diem tim kiem -> ket qua)=%.4f)' % (K, l0), flush=True)
    nv = max(1000, int(N * a.val)); tr = slice(nv, N); va = slice(0, nv)
    if a.init: net, _ = load_net(a.init)
    else: net = Net(a.hidden, rng)
    m = {k: np.zeros_like(v) for k, v in net.p.items()}; v2 = {k: np.zeros_like(v) for k, v in net.p.items()}
    t = 0; B = a.batch
    def batch_xy(ix, shuffled=True):
        bd = d['b'][ix]; s = stm[ix]
        return to_csr(feats(bd, s)), to_csr(feats(bd, 1 - s)), ix
    def evaluate():
        tot = 0; nn_bce = 0; ts_bce = 0; n = 0
        for i in range(0, nv, 16384):
            ix = np.arange(i, min(nv, i + 16384)); Xs, Xo, _ = batch_xy(ix)
            o = net.forward(Xs, Xo) * SC; p = 1 / (1 + np.exp(-o / K)); y = (res[ix] + 1) / 2
            tg = a.lam / (1 + np.exp(-sc[ix] / K)) + (1 - a.lam) * y
            tot += np.sum((p - tg) ** 2); n += len(ix)
            pc = np.clip(p, 1e-6, 1 - 1e-6); nn_bce += -np.sum(y * np.log(pc) + (1 - y) * np.log(1 - pc))
            q = np.clip(1 / (1 + np.exp(-sc[ix] / K)), 1e-6, 1 - 1e-6); ts_bce += -np.sum(y * np.log(q) + (1 - y) * np.log(1 - q))
        return tot / n, nn_bce / n, ts_bce / n
    steps_per = (N - nv) // B; total = steps_per * a.epochs; t0 = time.time()
    for ep in range(a.epochs):
        order = rng.permutation(np.arange(nv, N))
        lsum = 0
        for bi in range(steps_per):
            ix = np.sort(order[bi * B:(bi + 1) * B]); Xs, Xo, _ = batch_xy(ix)
            o, c = net.forward(Xs, Xo, cache=True); ev = o * SC
            p = 1 / (1 + np.exp(-ev / K)); y = (res[ix] + 1) / 2
            tg = a.lam / (1 + np.exp(-sc[ix] / K)) + (1 - a.lam) * y
            dEv = 2 * (p - tg) * p * (1 - p) / K / len(ix)
            g = net.backward(Xs, Xo, c, (dEv * SC).astype(np.float32))
            lr = a.lr * (0.5 * (1 + np.cos(np.pi * t / total)) * 0.97 + 0.03); t += 1
            for k in net.p:
                m[k] = 0.9 * m[k] + 0.1 * g[k]; v2[k] = 0.999 * v2[k] + 0.001 * g[k] ** 2
                mh = m[k] / (1 - 0.9 ** t); vh = v2[k] / (1 - 0.999 ** t)
                net.p[k] -= (lr * mh / (np.sqrt(vh) + 1e-8)).astype(np.float32)
            lsum += float(np.mean((p - tg) ** 2))
        vl, nb, tb = evaluate()
        print('epoch %2d  train %.5f  val %.5f  | BCE ket qua: mang %.4f  diem-tim-kiem %.4f  | %.0fs' % (ep + 1, lsum / steps_per, vl, nb, tb, time.time() - t0), flush=True)
        save(net, K, a.out)
    print('da luu', a.out)

if __name__ == '__main__':
    main()
