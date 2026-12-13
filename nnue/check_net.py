#!/usr/bin/env python3
"""Kiem tra mang nnue.bin: C++ (kami_nnue_test) phai cho ra CUNG diem so nguyen voi tham chieu numpy, va accumulator tang dan phai khop tinh lai.
  python3 nnue/check_net.py nnue.bin <duong dan kami_nnue_test> [nnue/test_positions.txt]"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nnue_ref as R
net, exe = sys.argv[1], sys.argv[2]
pos = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_positions.txt")
q = R.read_bin(net)
p = subprocess.run([exe, net, pos], capture_output=True, text=True)
cpp = [int(l.split()[2]) for l in p.stdout.splitlines() if l.startswith("EV")]
rows = [l.split() for l in open(pos) if l.strip()]
py = [R.eval_board(q, b, r == "1") for b, r in rows]
bad = sum(1 for a, b in zip(cpp, py) if a != b)
print("vi tri: %d | khac numpy: %d | %s" % (len(py), bad, [l for l in p.stdout.splitlines() if l.startswith("SELFTEST")]))
if p.returncode != 0 or bad or len(cpp) != len(py):
    print(p.stderr); sys.exit(1)
print("OK: C++ khop numpy va accumulator tang dan dung")
