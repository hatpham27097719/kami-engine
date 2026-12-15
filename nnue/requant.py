#!/usr/bin/env python3
"""Xuat lai mang tu checkpoint so thuc (ckpt.pt) sang nnue.bin v2 (luong tu hoa min hon). KHONG can torch.
  python3 nnue/requant.py ckpt.pt nnue-v2.bin --like nnue.bin          # lay K (outScale) tu mang cu
  python3 nnue/requant.py ckpt.pt nnue-v2.bin --K 200 [--data "data/*.gz"]   # --data: in sai lech so voi mang so thuc"""
import argparse, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nnue_ref as R, ckpt_numpy as C

ap = argparse.ArgumentParser()
ap.add_argument("ckpt"); ap.add_argument("out")
ap.add_argument("--K", type=int, default=0); ap.add_argument("--like", default="", help="nnue.bin cu de lay K")
ap.add_argument("--data", nargs="*", default=[]); ap.add_argument("--n", type=int, default=3000)
a = ap.parse_args()
K = a.K or (R.read_bin(a.like)["out_scale"] if a.like else 0)
if not K: sys.exit("can --K hoac --like")
sd = C.load_state_dict(a.ckpt)
g = lambda k: sd[k].astype(np.float64)
ftw, ftb, w1, b1 = g("ft.weight")[:R.NN_IN], g("ftb"), g("l1.weight"), g("l1.bias")
w2, b2 = g("l2.weight")[0], float(g("l2.bias")[0])
q = R.quantize2(ftw, ftb, w1, b1, w2, b2, K)
R.write_bin(q, a.out)
print("ghi %s | K=%d | thang FT = 255<<%d | can tren |acc| = %.0f / 32767" % (a.out, K, q["ft_shift"], R.ft_bound(ftw, ftb) * (R.QA << q["ft_shift"])))
if a.data:
    import data as D
    nib, sc, stm, res = D.load_files(a.data); n = min(a.n, len(sc)); fs, fo = D.features(nib[:n], stm[:n])
    P = np.vstack([ftw, np.zeros((1, ftw.shape[1]))])
    A = np.concatenate([ftb + P[fs].sum(1), ftb + P[fo].sum(1)], 1)
    cpf = np.clip((np.clip(np.clip(A, 0, 1) @ w1.T + b1, 0, 1) @ w2 + b2) * K, -R.CLAMP, R.CLAMP)
    def ev(qq): return np.array([R.eval_from_acc(qq, R.accumulate(qq, nib[i].astype(np.int32)), int(stm[i])) for i in range(n)], dtype=np.float64)
    c2 = ev(R.read_bin(a.out)); d = np.abs(c2 - cpf)
    print("sai lech so voi mang so thuc tren %d vi tri: trung binh %.2f cp, p95 %.1f, max %.0f" % (n, d.mean(), np.percentile(d, 95), d.max()))
    if a.like:
        d1 = np.abs(ev(R.read_bin(a.like)) - cpf)
        print("(mang cu %s: trung binh %.2f cp, p95 %.1f, max %.0f)" % (a.like, d1.mean(), np.percentile(d1, 95), d1.max()))
