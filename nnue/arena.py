#!/usr/bin/env python3
"""So sanh 2 mang NNUE (hoac HCE) bang cach cho dau truc tiep.   "-" = ham danh gia tay cu (HCE); "file.bin,lz=N" dat bien do lazy eval (0 = tat, mac dinh 250).
  python3 nnue/arena.py --a - --b nnue.bin --games 200 --ms 200
In "Elo(B - A)" va sai so. Dung chung ma nguon engine.cpp cua repo (khong nhung mang nao: mang chi nap tu file)."""
import argparse, math, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ENG = os.path.dirname(HERE)
BUILD = os.path.join(HERE, "arena_build")

def build():
    os.makedirs(BUILD, exist_ok=True)
    for d in ("a", "b"):
        os.makedirs(os.path.join(BUILD, d), exist_ok=True)
        for f in ("engine.cpp", "engine.h", "tables.inc", "nnue.inc", "tuned_params.h"):      # KHONG chep nnue_blob.h
            if os.path.exists(os.path.join(ENG, f)): shutil.copy(os.path.join(ENG, f), os.path.join(BUILD, d, f))
    with open(os.path.join(BUILD, "b", "engine.h"), "a") as f: f.write("\n// b\n")
    flags = "-O3 -ffp-contract=off -std=c++17 -pthread -DKAMI_TT_BITS=20".split()
    sh = lambda c: subprocess.check_call(c, cwd=BUILD)
    sh(["g++"] + flags + ["-c", "-Dkami=kamiA", "-I", "a", "a/engine.cpp", "-o", "a.o"])
    sh(["g++"] + flags + ["-c", "-Dkami=kamiB", "-I", "b", "b/engine.cpp", "-o", "b.o"])
    sh(["g++", "-O3", "-std=c++17", "-pthread", "-I", BUILD, os.path.join(HERE, "arena.cpp"), "a.o", "b.o", "-o", "arena"])

def play(na, nb, games, ms, seed, pct=100):
    out = subprocess.check_output([os.path.join(BUILD, "arena"), str(games), str(ms), str(seed), na, nb, str(pct)], cwd=BUILD).decode()
    for line in out.splitlines():
        if line.startswith("RES"): _, w, d, l = line.split(); return int(w), int(d), int(l)
    raise RuntimeError(out)

def report(w, d, l):
    n = w + d + l; sb = (l + 0.5 * d) / n
    var = (l * (1 - sb) ** 2 + d * (0.5 - sb) ** 2 + w * sb ** 2) / n
    elo = 0 if sb <= 0 or sb >= 1 else 400 * math.log10(sb / (1 - sb))
    se = 0 if sb <= 0 or sb >= 1 else (400 / math.log(10)) * math.sqrt(var / n) / (sb * (1 - sb))
    return sb, elo, se

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--a", default="-"); p.add_argument("--b", required=True)
    p.add_argument("--games", type=int, default=100); p.add_argument("--ms", type=int, default=200)
    p.add_argument("--seed", type=int, default=777)
    p.add_argument("--a-time", type=int, default=100, help="thoi gian cua A tinh theo %% so voi B (vd. 140 = A duoc nhieu hon 40%%: mo phong ben A nhanh hon)"); p.add_argument("--out", default="")
    a = p.parse_args()
    def norm(sp):       # "-" | "file.bin" | "file.bin,lz=250"
        f, *rest = sp.split(",")
        return sp if f == "-" else ",".join([os.path.abspath(f)] + rest)
    na, nb = norm(a.a), norm(a.b)
    build()
    workers = max(1, os.cpu_count() or 1)
    per = max(2, 2 * math.ceil(a.games / (2 * workers)))
    with ThreadPoolExecutor(workers) as ex:
        r = [f.result() for f in [ex.submit(play, na, nb, per, a.ms, a.seed * 1000 + i, a.a_time) for i in range(workers)]]
    w, d, l = (sum(x[i] for x in r) for i in range(3))
    sb, elo, se = report(w, d, l)
    msg = "A (%s) %d - hoa %d - B (%s) %d | diem B %.3f => Elo(B - A) = %+.0f (sai so ~ +-%.0f)  [%d van, %d ms/nuoc, A co %d%% thoi gian]" % (
        os.path.basename(na.split(",")[0]) + (("," + ",".join(na.split(",")[1:])) if "," in na else ""), w, d, os.path.basename(nb.split(",")[0]) + (("," + ",".join(nb.split(",")[1:])) if "," in nb else ""), l, sb, elo, se, w + d + l, a.ms, a.a_time)
    print(msg)
    if a.out: open(a.out, "w").write(msg + "\n")
