#!/usr/bin/env python3
"""nnue.bin -> nnue_blob.h (mang nhung thang vao .so).  dung: python3 nnue/bin2h.py nnue.bin nnue_blob.h"""
import sys
d = open(sys.argv[1], "rb").read()
with open(sys.argv[2], "w") as f:
    f.write("// AUTO-GENERATED tu %s (%d byte). Khong sua tay.\n#pragma once\n" % (sys.argv[1], len(d)))
    f.write("static const unsigned char kami_nnue_blob[%d]={\n" % len(d))
    for i in range(0, len(d), 32):
        f.write(",".join(str(b) for b in d[i:i + 32]) + ("," if i + 32 < len(d) else "") + "\n")
    f.write("};\n")
print("ghi", sys.argv[2], len(d), "byte")
