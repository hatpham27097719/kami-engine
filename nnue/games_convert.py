#!/usr/bin/env python3
"""Chuyen kho van co sang dinh dang cua kami_import (moi van 1 dong:  <ket qua> [@black] <nuoc ICCS> ...).
  python3 nnue/games_convert.py --fmt app  kho.json  > games/kho.txt
Dinh dang dau vao ho tro:
  app   : JSON (1 mang cac van, HOAC moi dong 1 object JSON). Moi van: {"result": "win|lose|draw|red|black|1-0|0-1|1/2-1/2",
          "moves": [[hang_di, cot_di, hang_den, cot_den], ...], "gameStartRed": true}   (nhu moveHistory cua app Kami; hang 0 = hang cua Den)
          gameStartRed=false => toa do duoc lat (9-hang, 8-cot) va van bat dau voi ben Den, giong learnFinishedGame trong app.
  iccs  : van ban san dang "<ket qua> nuoc nuoc ..." -> chi kiem tra va chuan hoa (bo qua dong sai)
Ban ghi 'result': "win" = Do thang (nhu app).  Neu kho cua ban o dinh dang khac, gui vai van mau de them bo chuyen doi."""
import argparse, json, sys

RES = {"win": "1-0", "red": "1-0", "1-0": "1-0", "r": "1-0",
       "lose": "0-1", "loss": "0-1", "black": "0-1", "0-1": "0-1", "b": "0-1",
       "draw": "1/2-1/2", "1/2-1/2": "1/2-1/2", "0.5-0.5": "1/2-1/2", "d": "1/2-1/2"}

def iccs(r1, c1, r2, c2):
    return "%s%d%s%d" % (chr(97 + c1), 9 - r1, chr(97 + c2), 9 - r2)

def conv_app(obj):
    res = RES.get(str(obj.get("result", "")).strip().lower())
    if not res: return None
    red_first = obj.get("gameStartRed", True)
    out = []
    for m in obj["moves"]:
        r1, c1, r2, c2 = [int(x) for x in m[:4]]
        if red_first is False:
            r1, c1, r2, c2 = 9 - r1, 8 - c1, 9 - r2, 8 - c2
        if not all(0 <= v <= 9 for v in (r1, r2)) or not all(0 <= v <= 8 for v in (c1, c2)): return None
        out.append(iccs(r1, c1, r2, c2))
    return res + ("" if red_first is not False else " @black") + " " + " ".join(out)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fmt", choices=["app", "iccs"], default="app"); ap.add_argument("files", nargs="+")
    a = ap.parse_args(); ok = bad = 0
    for fn in a.files:
        txt = open(fn, encoding="utf-8").read()
        if a.fmt == "iccs":
            for line in txt.splitlines():
                if line.strip() and not line.lstrip().startswith("#"): print(line.strip()); ok += 1
            continue
        items = []
        s = txt.lstrip()
        if s.startswith("["):
            items = json.loads(txt)
        else:
            for line in txt.splitlines():
                line = line.strip()
                if line:
                    try: items.append(json.loads(line))
                    except Exception: bad += 1
        for it in items:
            try: line = conv_app(it)
            except Exception: line = None
            if line: print(line); ok += 1
            else: bad += 1
    print("# chuyen xong: %d van, bo qua %d" % (ok, bad), file=sys.stderr)

if __name__ == "__main__":
    main()
