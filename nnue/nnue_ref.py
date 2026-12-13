#!/usr/bin/env python3
"""Tham chieu numpy cho mang Kami NNUE: dac trung, luong tu hoa, ghi/doc nnue.bin, tinh diem so nguyen.
Khop tung bit voi nnue.inc (C++). Khong can torch."""
import struct
import numpy as np

NN_IN, NN_H, NN_L1 = 1260, 256, 32
QA, QB = 255, 64
CLAMP = 4000
HDR = 32

def make_lut():
    """LUT[c][code][sq] -> chi so dac trung (0..1259), -1 neu o trong. c = goc nhin (0 Do, 1 Den)."""
    lut = -np.ones((2, 16, 90), dtype=np.int32)
    for c in range(2):
        for code in range(16):
            s, t = code >> 3, code & 7
            if code == 0 or t < 1 or t > 7:
                continue
            for sq in range(90):
                rel = 1 if s != c else 0
                q = 89 - sq if c else sq
                lut[c, code, sq] = (rel * 7 + (t - 1)) * 90 + q
    return lut

LUT = make_lut()
CODE = {ch: i + 1 for i, ch in enumerate("RNBAKCP")}
CODE.update({ch.lower(): i + 9 for i, ch in enumerate("RNBAKCP")})

def board_to_codes(b90):
    return np.array([CODE.get(ch, 0) for ch in b90], dtype=np.int32)

def quantize(ftw, ftb, w1, b1, w2, b2, out_scale):
    """ftw [1260,H], ftb [H], w1 [32,2H], b1 [32], w2 [32], b2 scalar (float). Tra ve dict so nguyen."""
    H = ftw.shape[1]
    q = {}
    q["out_scale"] = int(out_scale)
    q["ftw"] = np.clip(np.rint(ftw * QA), -32768, 32767).astype(np.int16)
    q["ftb"] = np.clip(np.rint(ftb * QA), -32768, 32767).astype(np.int16)
    q["w1t"] = np.clip(np.rint(w1.T * QB), -127, 127).astype(np.int8)          # [2H, 32]
    q["b1"] = np.rint(b1 * QA * QB).astype(np.int64).clip(-2**31, 2**31 - 1).astype(np.int32)
    q["w2"] = np.clip(np.rint(w2 * QB), -32768, 32767).astype(np.int16)
    q["b2"] = int(np.clip(np.rint(float(b2) * QA * QB), -2**31, 2**31 - 1))
    q["H"] = H
    return q

def write_bin(q, path):
    H = q["H"]
    with open(path, "wb") as f:
        f.write(b"KNN1")
        f.write(struct.pack("<IIIIi", 1, NN_IN, H, NN_L1, q["out_scale"]))
        f.write(b"\0" * (HDR - 24))
        f.write(q["ftb"].astype("<i2").tobytes())
        f.write(q["ftw"].astype("<i2").tobytes())
        f.write(q["b1"].astype("<i4").tobytes())
        f.write(q["w1t"].astype("i1").tobytes())
        f.write(q["w2"].astype("<i2").tobytes())
        f.write(struct.pack("<i", q["b2"]))

def read_bin(path):
    d = open(path, "rb").read()
    assert d[:4] == b"KNN1", "sai magic"
    ver, nin, H, nl1, osc = struct.unpack("<IIIIi", d[4:24])
    assert ver == 1 and nin == NN_IN and nl1 == NN_L1
    p = HDR
    def take(n, dt):
        nonlocal p
        a = np.frombuffer(d, dtype=dt, count=n, offset=p); p += a.nbytes; return a.copy()
    q = {"H": H, "out_scale": osc}
    q["ftb"] = take(H, "<i2"); q["ftw"] = take(NN_IN * H, "<i2").reshape(NN_IN, H)
    q["b1"] = take(NN_L1, "<i4"); q["w1t"] = take(2 * H * NN_L1, "i1").reshape(2 * H, NN_L1)
    q["w2"] = take(NN_L1, "<i2"); q["b2"] = int(take(1, "<i4")[0])
    assert p == len(d), "thua/thieu byte"
    return q

def accumulate(q, codes):
    """codes [90] -> acc int16 [2, H] (c = 0 Do, 1 Den), tinh lai tu dau (cong vong int16 nhu C++)."""
    H = q["H"]
    acc = np.zeros((2, H), dtype=np.int64)
    for c in range(2):
        acc[c] = q["ftb"].astype(np.int64)
        for sq in range(90):
            f = LUT[c, codes[sq], sq]
            if codes[sq] and f >= 0:
                acc[c] += q["ftw"][f].astype(np.int64)
    return ((acc + 32768) % 65536 - 32768).astype(np.int16)

def eval_from_acc(q, acc, stm):
    """Diem goc nhin BEN DANG DI (centipawn, so nguyen), da kep +-CLAMP."""
    H = q["H"]
    a = np.concatenate([acc[stm], acc[stm ^ 1]]).astype(np.int64)
    a = np.clip(a, 0, QA)
    s = q["b1"].astype(np.int64) + a @ q["w1t"].astype(np.int64)
    z = np.clip(s, 0, QA * QB) >> 6
    out = int(q["b2"]) + int((z * q["w2"].astype(np.int64)).sum())
    x = out * q["out_scale"]
    cp = abs(x) // (QA * QB) * (1 if x >= 0 else -1)          # chia cat ve 0 nhu C++
    return int(max(-CLAMP, min(CLAMP, cp)))

def eval_board(q, b90, red_to_move):
    return eval_from_acc(q, accumulate(q, board_to_codes(b90)), 0 if red_to_move else 1)

def material_net(H=NN_H, K=400):
    """Mang 'vat chat' viet tay (de kiem thu + khoi dau): diem ~ vat chat (cp). Dung de thu quy uoc dau/goc nhin."""
    val = {1: 650, 2: 290, 3: 120, 4: 120, 5: 0, 6: 250, 7: 100}
    span = 8000.0
    ftw = np.zeros((NN_IN, H), dtype=np.float64); ftb = np.zeros(H); ftb[0] = 0.5
    for rel in range(2):
        for t in range(1, 8):
            for q in range(90):
                ftw[(rel * 7 + t - 1) * 90 + q, 0] = (1 if rel == 0 else -1) * val[t] / span
    w1 = np.zeros((NN_L1, 2 * H)); w1[0, 0] = 1.0
    b1 = np.zeros(NN_L1)
    w2 = np.zeros(NN_L1); w2[0] = span / K
    b2 = -0.5 * span / K
    return quantize(ftw, ftb, w1, b1, w2, b2, K)

def random_net(seed=1, H=NN_H, K=400, scale=0.15):
    r = np.random.RandomState(seed)
    ftw = r.randn(NN_IN, H) * scale; ftb = r.rand(H) * 0.4
    w1 = r.randn(NN_L1, 2 * H) * 0.08; b1 = r.rand(NN_L1) * 0.3
    w2 = r.randn(NN_L1) * 0.9; b2 = r.randn() * 0.2
    return quantize(ftw, ftb, w1, b1, w2, b2, K)

if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 3 and sys.argv[1] == "material":
        write_bin(material_net(), sys.argv[2]); print("ghi", sys.argv[2])
    elif len(sys.argv) >= 3 and sys.argv[1] == "random":
        write_bin(random_net(int(sys.argv[3]) if len(sys.argv) > 3 else 1), sys.argv[2]); print("ghi", sys.argv[2])
    else:
        print("dung: nnue_ref.py material|random out.bin [seed]")
