#!/usr/bin/env python3
"""Doc du lieu kami_gen (ban ghi 48 byte) va tao dac trung cho huan luyen. Chi can numpy."""
import glob, gzip, os
import numpy as np
from nnue_ref import LUT, NN_IN

REC = 48
PAD = NN_IN          # chi so dem (hang 0 trong bang nhung)
MAXF = 32            # toi da 32 quan moi ben ban co

def load_files(patterns):
    """Tra ve (boards uint8 [N,90], score int16 [N], stm uint8 [N], result int8 [N] (-1/0/1 goc nhin ben dang di))."""
    files = []
    for p in patterns:
        files += sorted(glob.glob(p, recursive=True))
    chunks = []
    for f in files:
        raw = gzip.open(f, "rb").read() if f.endswith(".gz") else open(f, "rb").read()
        n = len(raw) // REC
        if n:
            chunks.append(np.frombuffer(raw, dtype=np.uint8, count=n * REC).reshape(n, REC))
    if not chunks:
        raise SystemExit("khong tim thay du lieu: %s" % patterns)
    a = np.concatenate(chunks)
    return decode(a)

def decode(a):
    n = a.shape[0]
    nib = np.empty((n, 90), dtype=np.uint8)
    nib[:, 0::2] = a[:, :45] & 15
    nib[:, 1::2] = a[:, :45] >> 4
    score = (a[:, 45].astype(np.int32) | (a[:, 46].astype(np.int32) << 8)).astype(np.int16)
    flags = a[:, 47]
    stm = (flags & 1).astype(np.uint8)
    res = ((flags >> 1) & 3).astype(np.int8) - 1
    return nib, score, stm, res

def features(boards, stm):
    """boards uint8 [B,90], stm uint8 [B] -> (fs, fo) int64 [B,MAXF]: chi so dac trung goc nhin ben dang di / ben kia (PAD = trong)."""
    B = boards.shape[0]
    sq = np.arange(90)
    out = []
    for c in (0, 1):
        f = LUT[c][boards.astype(np.int64), sq[None, :]]            # [B,90], -1 neu trong
        f = np.where(f < 0, PAD, f)
        f.sort(axis=1)                                              # PAD (lon nhat) don ve cuoi
        out.append(f[:, :MAXF])
    red, black = out
    s = stm.astype(bool)[:, None]
    fs = np.where(s, black, red)     # goc nhin cua ben dang di
    fo = np.where(s, red, black)     # goc nhin cua ben con lai
    return fs.astype(np.int64), fo.astype(np.int64)
