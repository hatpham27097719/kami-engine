#!/usr/bin/env python3
r"""Chuyen kho van co sang dinh dang cua kami_import (moi van 1 dong:  <ket qua> [@black] <nuoc ICCS> ...).

  python3 nnue/games_convert.py --fmt text --max-games 6000 --seed 1 kho1.txt kho2.zip > games.txt
  python3 nnue/games_convert.py --fmt app  kho.json  > games/kho.txt

--fmt text : van ban giong het o nhap cua Book_Tool.html: cac van cach nhau bang dong "..." ; moi van la cac nuoc di + ket qua.
             Doc duoc TAT CA dinh dang cua Book_Tool (tu nhan dang tung van):
               1. Tieng Viet day du:  Phao 2 binh 5 / Xe truoc 1 tien 3 / Ma 2 tien 3 (co dau hoac khong dau)
               2. Rut gon:            X2.1  P2-5  Xt.3  Tg5/1  (. tien, - binh, / hoac \ thoai; t s g = truoc sau giua)
               3. Cot a-i, hang 1-10: Pc5 Nhg8 Cgxc7 Rab10 Che3
               4. Toa do:             H2-E2 (hang 0 = hang cuoi cua Do), kem so thu tu "1." neu co; cung doc duoc "h2e2" (ICCS)
               5. clubxiangqi/WXF:    C2.5 h2+3 R+.2 (CHOA = Den)
               6. Tieng Trung:        炮二平五 馬２進３ 前炮平四
             Ket qua: "Do thang" / "Den thang" / 1-0 / 0-1 / 1/2-1/2 / 紅勝... (dung ban ghi cuoi cung trong van); "Do di truoc"/"Den di truoc".
             Quy uoc nhu Book_Tool: 1-0 = ben di truoc thang.  Dong "<ket qua> <nuoc ICCS>..." (dinh dang goc cua kami_import) cung duoc.
             Nuoc "mo ho" (hai quan cung loai cung cot) duoc giai bang cach nhin truoc cac nuoc sau, giong Book_Tool.
             Moi nuoc duoc phat lai bang luat co tuong; van co nuoc sai bi bo (hoac cat, xem --keep-prefix).  Doc duoc ca .txt, .gz, .zip.
             --max-games N : lay ngau nhien N van (da bo trung lap) -> kiem soat thoi gian nhap.
             --keep-prefix K : van co nuoc "mo ho" (hai quan cung loai cung cot) hoac sai: giu phan dau neu >= K nuoc (mac dinh bo ca van).
--fmt app  : JSON (1 mang cac van, HOAC moi dong 1 object JSON). Moi van: {"result": "win|lose|draw|red|black|1-0|0-1|1/2-1/2",
             "moves": [[hang_di, cot_di, hang_den, cot_den], ...], "gameStartRed": true}   (nhu moveHistory cua app Kami; hang 0 = hang cua Den)
             gameStartRed=false => toa do duoc lat (9-hang, 8-cot) va van bat dau voi ben Den, giong learnFinishedGame trong app.
--fmt iccs : van ban san dang "<ket qua> nuoc nuoc ..." -> chi kiem tra va chuan hoa (bo qua dong sai).
Ban ghi 'result': "win" = Do thang (nhu app)."""
import argparse, json, sys, re, random, gzip, zipfile, io, os, unicodedata

RES = {"win": "1-0", "red": "1-0", "1-0": "1-0", "r": "1-0",
       "lose": "0-1", "loss": "0-1", "black": "0-1", "0-1": "0-1", "b": "0-1",
       "draw": "1/2-1/2", "1/2-1/2": "1/2-1/2", "0.5-0.5": "1/2-1/2", "d": "1/2-1/2",
       "\u00bd-\u00bd": "1/2-1/2", "=": "1/2-1/2"}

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

# ======================= luat co tuong (de phat lai van) =======================
# ban co b[hang][cot]; hang 0 = hang duoi cua Do (hang "1"), hang 9 = hang cua Den. Do: chu hoa, Den: chu thuong.
def initial_board():
    b = [[None] * 9 for _ in range(10)]
    for c, ch in enumerate("RNBAKABNR"):
        b[0][c] = ch; b[9][c] = ch.lower()
    b[2][1] = b[2][7] = "C"; b[7][1] = b[7][7] = "c"
    for c in (0, 2, 4, 6, 8):
        b[3][c] = "P"; b[6][c] = "p"
    return b

ORTH = ((1, 0), (-1, 0), (0, 1), (0, -1))
DIAG = ((1, 1), (1, -1), (-1, 1), (-1, -1))

def piece_moves(b, r, c):
    """Cac nuoc di gia hop le (chua kiem tra chieu tuong) cua quan tai (r,c)."""
    ch = b[r][c]; red = ch.isupper(); t = ch.upper(); out = []
    def ok(r2, c2):
        if not (0 <= r2 < 10 and 0 <= c2 < 9): return False
        q = b[r2][c2]
        return q is None or q.isupper() != red
    if t == "K":
        for dr, dc in ORTH:
            r2, c2 = r + dr, c + dc
            if 3 <= c2 <= 5 and ((0 <= r2 <= 2) if red else (7 <= r2 <= 9)) and ok(r2, c2): out.append((r2, c2))
    elif t == "A":
        for dr, dc in DIAG:
            r2, c2 = r + dr, c + dc
            if 3 <= c2 <= 5 and ((0 <= r2 <= 2) if red else (7 <= r2 <= 9)) and ok(r2, c2): out.append((r2, c2))
    elif t == "B":
        for dr, dc in DIAG:
            r2, c2 = r + 2 * dr, c + 2 * dc
            if not (0 <= r2 < 10 and 0 <= c2 < 9): continue
            if ((r2 > 4) if red else (r2 < 5)): continue
            if b[r + dr][c + dc] is None and ok(r2, c2): out.append((r2, c2))
    elif t == "N":
        for dr, dc in ORTH:
            lr, lc = r + dr, c + dc
            if not (0 <= lr < 10 and 0 <= lc < 9) or b[lr][lc] is not None: continue
            for s in (-1, 1):
                r2, c2 = (r + 2 * dr, c + s) if dr else (r + s, c + 2 * dc)
                if ok(r2, c2): out.append((r2, c2))
    elif t == "R":
        for dr, dc in ORTH:
            r2, c2 = r + dr, c + dc
            while 0 <= r2 < 10 and 0 <= c2 < 9:
                q = b[r2][c2]
                if q is None: out.append((r2, c2))
                else:
                    if q.isupper() != red: out.append((r2, c2))
                    break
                r2 += dr; c2 += dc
    elif t == "C":
        for dr, dc in ORTH:
            r2, c2 = r + dr, c + dc
            while 0 <= r2 < 10 and 0 <= c2 < 9 and b[r2][c2] is None:
                out.append((r2, c2)); r2 += dr; c2 += dc
            r2 += dr; c2 += dc          # nhay qua quan chan
            while 0 <= r2 < 10 and 0 <= c2 < 9:
                q = b[r2][c2]
                if q is not None:
                    if q.isupper() != red: out.append((r2, c2))
                    break
                r2 += dr; c2 += dc
    elif t == "P":
        f = 1 if red else -1
        if ok(r + f, c): out.append((r + f, c))
        if ((r >= 5) if red else (r <= 4)):
            for dc in (-1, 1):
                if ok(r, c + dc): out.append((r, c + dc))
    return out

def in_check(b, red):
    """Tuong cua ben `red` co dang bi chieu (ke ca hai tuong doi mat) khong."""
    k = "K" if red else "k"; kr = kc = -1
    for r in range(10):
        for c in range(9):
            if b[r][c] == k: kr, kc = r, c
    if kr < 0: return True
    ek = "k" if red else "K"
    for r in range(10):
        if b[r][kc] == ek:
            lo, hi = min(r, kr) + 1, max(r, kr)
            if all(b[x][kc] is None for x in range(lo, hi)): return True
    for r in range(10):
        for c in range(9):
            q = b[r][c]
            if q is not None and q.isupper() != red and q.upper() != "K":
                if (kr, kc) in piece_moves(b, r, c): return True
    return False

def legal(b, r, c, r2, c2):
    """Nuoc (r,c)->(r2,c2) co hop le khong (quan dung mau, di dung luat, tuong khong bi chieu sau nuoc di)."""
    ch = b[r][c]
    if ch is None or (r2, c2) not in piece_moves(b, r, c): return False
    cap = b[r2][c2]; b[r2][c2] = ch; b[r][c] = None
    bad = in_check(b, ch.isupper())
    b[r][c] = ch; b[r2][c2] = cap
    return not bad

# ======================= chuyen tu Book_Tool.html: doc nuoc di =======================
# (cung quy uoc: "file" = cot dem tu phai sang trai voi Do, tu trai sang phai voi Den; ban co o day: hang 0 = hang cuoi cua Do)
def file_of(red, c): return 9 - c if red else c + 1

def front_first(rows, red):
    return sorted(rows, reverse=red)          # Do: hang lon = phia truoc; Den: hang nho = phia truoc

def same_type_on_file(b, ch, c): return [r for r in range(10) if b[r][c] == ch]

PIECE_RE = re.compile(r"^(xe|xa|m\u00e3|ma|ph\u00e1o|phao|t\u1ed1t|tot|ch\u1ed1t|chot|s\u0129|s\u1ef9|si|sy|t\u01b0\u1ee3ng|t\u01b0\u01a1ng|tuong|t\u01b0\u1edbng)$")

def piece_set(tok):
    if tok in ("xe", "xa"): return ["R"]
    if tok in ("m\u00e3", "ma"): return ["N"]
    if tok in ("ph\u00e1o", "phao"): return ["C"]
    if tok in ("t\u1ed1t", "tot", "ch\u1ed1t", "chot"): return ["P"]
    if tok in ("s\u0129", "s\u1ef9", "si", "sy"): return ["A"]
    if tok == "t\u01b0\u1ee3ng": return ["B"]
    if tok == "t\u01b0\u1edbng": return ["K"]
    return ["K", "B"]

def verb_of(tok):
    if tok in ("ti\u1ebfn", "tien", "t\u1edbi", "toi"): return "f"
    if tok in ("tho\u00e1i", "thoai", "lui"): return "b"
    if tok in ("b\u00ecnh", "binh", "ngang"): return "h"
    return None

def prefix_of(tok):
    if tok in ("tr\u01b0\u1edbc", "truoc"): return "F"
    if tok == "sau": return "L"
    if tok in ("gi\u1eefa", "giua"): return "M"
    return None

def num_of(tok):
    if re.fullmatch(r"[1-9]", tok): return int(tok)
    if re.fullmatch(r"[lI|!i]", tok): return 1
    return 0

def tokenize(text):
    s = unicodedata.normalize("NFC", text)
    s = re.sub(r"[\u00b7\u2022.,;:()\[\]{}\u2014\u2013\-_*]", " ", s)
    s = re.sub(r"([^\s0-9])([0-9])", r"\1 \2", s)
    s = re.sub(r"([0-9])([^\s0-9])", r"\1 \2", s)
    out = []
    for w in s.split():
        out.append(w if re.fullmatch(r"[lI|!]", w) else w.lower())
    return out

def parse_moves_vn(text):
    tk = tokenize(text); res = []; i = 0
    while i < len(tk):
        t = tk[i]
        if not PIECE_RE.match(t): i += 1; continue
        j = i + 1; prefix = None; file = 0
        pf = prefix_of(tk[j]) if j < len(tk) else None
        if pf: prefix = pf; j += 1
        f = num_of(tk[j]) if j < len(tk) else 0
        if f: file = f; j += 1
        v = verb_of(tk[j]) if j < len(tk) else None
        if not v or (not file and not prefix): i += 1; continue
        j += 1
        a = num_of(tk[j]) if j < len(tk) else 0
        if not a: i += 1; continue
        j += 1
        res.append({"text": " ".join(tk[i:j]), "pieces": piece_set(t), "prefix": prefix, "file": file, "verb": v, "arg": a})
        i = j
    return res

COMPACT = re.compile(r"^(Tg|X|M|P|C|B|T|S)([tsgTSG])?([1-9])?([.\-/\\])([1-9])(\+)?$")
def compact_move(tok):
    m = COMPACT.match(tok)
    if not m: return None
    pc, pre, file = m.group(1), m.group(2) or "", (int(m.group(3)) if m.group(3) else 0)
    if pc == "Tg" and pre: return None
    pieces = {"X": ["R"], "M": ["N"], "P": ["C"], "C": ["P"], "B": ["P"], "T": ["B"], "S": ["A"], "Tg": ["K"]}[pc]
    prefix = {"t": "F", "s": "L", "g": "M"}[pre.lower()] if pre else None
    if not file and not prefix: return None
    verb = "f" if m.group(4) == "." else ("h" if m.group(4) == "-" else "b")
    return {"text": tok, "pieces": pieces, "prefix": prefix, "file": file, "verb": verb, "arg": int(m.group(5)), "check": bool(m.group(6))}

ALG = re.compile(r"^(?:\d+\.+)?([RNBACPK])([a-i]|10|[1-9])?([x\u00d7:\-])?([a-i])(10|[1-9])(\+)?[#!?]*$")
def alg_move(tok):
    m = ALG.match(tok)
    if not m: return None
    dis = m.group(2); ff = fr = None
    if dis:
        if re.fullmatch(r"[a-i]", dis): ff = ord(dis) - 97
        else: fr = int(dis) - 1
    return {"text": re.sub(r"^\d+\.+", "", tok), "alg": True, "pieces": [m.group(1)], "ffile": ff, "frow": fr,
            "cap": m.group(3) in ("x", "\u00d7", ":"), "tr": int(m.group(5)) - 1, "tc": ord(m.group(4)) - 97, "check": bool(m.group(6))}

COORD = re.compile(r"^(?:\d+\.+)?([A-Ia-i])([0-9])[-\u2013\u2014x\u00d7:]?([A-Ia-i])([0-9])(\+)?$")
def coord_move(tok):
    m = COORD.match(tok)
    if not m: return None
    fc, tc = ord(m.group(1).upper()) - 65, ord(m.group(3).upper()) - 65
    fr, tr = int(m.group(2)), int(m.group(4))
    if fr == tr and fc == tc: return None
    return {"text": m.group(1).upper() + m.group(2) + "-" + m.group(3).upper() + m.group(4), "coord": True,
            "fr": fr, "fc": fc, "tr": tr, "tc": tc, "check": bool(m.group(5))}

SITE_DETECT = re.compile(r"(?:^|\s)(?:\d+\.+\s*)?[RHEAKrheak][1-9+\-][.+\-][1-9](?=\s|$)")
SITE_A = re.compile(r"^([RHCPEABKrhcpeabk])([1-9])([.+\-])([1-9])$")
SITE_B = re.compile(r"^([RHCPEABKrhcpeabk])([+\-])([.+\-])([1-9])$")
SITE_C = re.compile(r"^([Pp])([+\-.])([1-9])([.+\-])([1-9])$")
SITE_PC = {"R": ["R"], "H": ["N"], "C": ["C"], "P": ["P"], "E": ["B"], "B": ["B"], "A": ["A"], "K": ["K"]}
def site_move(tok):
    pre = None; file = 0
    m = SITE_A.match(tok)
    if m: pc, file, vb, ar = m.group(1), int(m.group(2)), m.group(3), int(m.group(4))
    else:
        m = SITE_B.match(tok)
        if m: pc, pre, vb, ar = m.group(1), ("F" if m.group(2) == "+" else "L"), m.group(3), int(m.group(4))
        else:
            m = SITE_C.match(tok)
            if not m: return None
            pc = m.group(1); pre = "F" if m.group(2) == "+" else ("L" if m.group(2) == "-" else "M")
            file = int(m.group(3)); vb = m.group(4); ar = int(m.group(5))
    return {"text": tok, "pieces": SITE_PC[pc.upper()], "prefix": pre, "file": file,
            "verb": "h" if vb == "." else ("f" if vb == "+" else "b"), "arg": ar}

def parse_site(text):
    res = []
    for w in text.replace("\r", "").split():
        t = re.sub(r"^\d+\.+(?=[A-Za-z])", "", w)
        if re.fullmatch(r"\d+\.+", t): continue
        sm = site_move(t)
        if sm: res.append(sm)
    return res

CN_PC = dict.fromkeys("\u8eca\u8f66\u4fe5", "R"); CN_PC.update(dict.fromkeys("\u99ac\u9a6c\u508c", "N"))
CN_PC.update(dict.fromkeys("\u8c61\u76f8", "B")); CN_PC.update(dict.fromkeys("\u58eb\u4ed5", "A"))
CN_PC.update(dict.fromkeys("\u5c07\u5c06\u5e25\u5e05", "K")); CN_PC.update(dict.fromkeys("\u70ae\u7832\u5305", "C"))
CN_PC.update(dict.fromkeys("\u5352\u5175", "P"))
CN_NUM = {"\u4e00": 1, "\u4e8c": 2, "\u4e09": 3, "\u56db": 4, "\u4e94": 5, "\u516d": 6, "\u4e03": 7, "\u516b": 8, "\u4e5d": 9}
for _i, _ch in enumerate("\uff11\uff12\uff13\uff14\uff15\uff16\uff17\uff18\uff19"): CN_NUM[_ch] = _i + 1
_CNP = "".join(CN_PC.keys()); _CND = "\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\uff11-\uff191-9"
CN_RE = re.compile("(\u524d|\u5f8c|\u540e|\u4e2d|\u4e8c|\u4e09|\u56db|\u4e94)?([" + _CNP + "])([" + _CND + "])?(\u9032|\u8fdb|\u9000|\u5e73)([" + _CND + "])")
def cn_num(c): return CN_NUM.get(c) or (int(c) if re.fullmatch(r"[1-9]", c) else 0)

def parse_chinese(text):
    res = []
    for m in CN_RE.finditer(text):
        g1, g2, g3, g4, g5 = m.groups()
        order = cn_num(g1) if g1 and cn_num(g1) else 0
        pre = {"\u524d": "F", "\u5f8c": "L", "\u540e": "L", "\u4e2d": "M"}.get(g1) if g1 and not order else None
        file = cn_num(g3) if g3 else 0; arg = cn_num(g5)
        verb = "h" if g4 == "\u5e73" else ("b" if g4 in ("\u9000",) else "f")
        if order:
            if file or CN_PC[g2] != "P": continue
            res.append({"text": m.group(0), "ordPos": order, "pieces": ["P"], "prefix": None, "file": 0, "verb": verb, "arg": arg}); continue
        if not arg: continue
        if pre and file: continue
        if not pre and not file: continue
        res.append({"text": m.group(0), "ordAlt": file if (CN_PC[g2] == "P" and 2 <= file <= 5 and not pre) else 0,
                    "pieces": [CN_PC[g2]], "prefix": pre, "file": file, "verb": verb, "arg": arg})
    return res

def parse_moves(text):
    if re.search(r"[\u4e00-\u9fff]", text): return parse_chinese(text)
    if SITE_DETECT.search(text): return parse_site(text)
    res = []; buf = []
    def flush():
        if buf: res.extend(parse_moves_vn(" ".join(buf))); buf.clear()
    for w in text.replace("\r", "").split():
        t = re.sub(r"^[(\[]+", "", w); t = re.sub(r"[,;:)\]]+$", "", t)
        cm = compact_move(t) or coord_move(t) or alg_move(t)
        if cm: flush(); res.append(cm)
        else: buf.append(w)
    flush()
    return res

def pseudo_from(b, red, types=None, col=None):
    """(r,c,r2,c2) gia hop (chua kiem tra chieu tuong) cua quan ben `red`, loc truoc theo loai quan / cot."""
    out = []
    for r in range(10):
        for c in range(9):
            ch = b[r][c]
            if ch is None or ch.isupper() != red: continue
            if types is not None and ch.upper() not in types: continue
            if col is not None and c != col: continue
            for (r2, c2) in piece_moves(b, r, c): out.append((r, c, r2, c2))
    return out

def resolve(b, red, pm):
    """-> {"mv": (r,c,r2,c2)} | {"err": str, "alts": [...]}."""
    if pm.get("coord"):
        ch = b[pm["fr"]][pm["fc"]]
        if ch is not None and ch.isupper() == red and legal(b, pm["fr"], pm["fc"], pm["tr"], pm["tc"]):
            return {"mv": (pm["fr"], pm["fc"], pm["tr"], pm["tc"])}
        return {"err": "Nuoc %s khong hop le" % pm["text"]}
    if pm.get("alg"):
        ac = []
        for (r, c, r2, c2) in pseudo_from(b, red, pm["pieces"]):
            if (r2, c2) != (pm["tr"], pm["tc"]): continue
            if pm["ffile"] is not None and c != pm["ffile"]: continue
            if pm["frow"] is not None and r != pm["frow"]: continue
            if pm["cap"] and b[r2][c2] is None: continue
            if legal(b, r, c, r2, c2): ac.append((r, c, r2, c2))
        if len(ac) > 1 and pm["ffile"] is None and pm["frow"] is None:
            av = [q for q in ac if q[1] == pm["tc"]]
            if len(av) == 1: ac = av
        if len(ac) == 1: return {"mv": ac[0]}
        if not ac: return {"err": "Khong co nuoc di hop le khop voi: " + pm["text"]}
        return {"err": "Nuoc mo ho: " + pm["text"], "alts": ac}
    fw = 1 if red else -1
    col = None
    if pm.get("file"): col = (9 - pm["file"]) if red else (pm["file"] - 1)     # cot cua quan di (file_of nguoc)
    def cands(match_extra):
        out = []
        for (r, c, r2, c2) in pseudo_from(b, red, pm["pieces"], col):
            ch = b[r][c]; t = ch.upper(); dr = r2 - r; dc = c2 - c
            if match_extra(r, c, r2, c2, ch, t, dr, dc) and legal(b, r, c, r2, c2): out.append((r, c, r2, c2))
        return out
    def base(r, c, r2, c2, ch, t, dr, dc):
        if pm.get("ordPos"): return False
        if pm["verb"] == "h":
            if dr != 0 or file_of(red, c2) != pm["arg"]: return False
        else:
            if dr == 0: return False
            if pm["verb"] == "f" and dr * fw < 0: return False
            if pm["verb"] == "b" and dr * fw > 0: return False
            if t in ("N", "B", "A"):
                if file_of(red, c2) != pm["arg"]: return False
            else:
                if abs(dr) != pm["arg"] or dc != 0: return False
        if pm["file"] and file_of(red, c) != pm["file"]: return False
        if pm["prefix"]:
            rows = same_type_on_file(b, ch, c)
            if len(rows) < 2: return False
            rows = front_first(rows, red); idx = rows.index(r)
            lab = "F" if idx == 0 else ("L" if idx == len(rows) - 1 else "M")
            if lab != pm["prefix"]: return False
        return True
    cand = cands(base)
    if len(cand) == 1: return {"mv": cand[0]}
    if not cand and (pm.get("ordAlt") or pm.get("ordPos")):
        ordn = pm.get("ordAlt") or pm.get("ordPos")
        def ordm(r, c, r2, c2, ch, t, dr, dc):
            if t != "P": return False
            if pm["verb"] == "h":
                if dr != 0 or file_of(red, c2) != pm["arg"]: return False
            else:
                if dr == 0 or (pm["verb"] == "f" and dr * fw < 0) or (pm["verb"] == "b" and dr * fw > 0) or abs(dr) != pm["arg"] or c2 != c: return False
            rows = same_type_on_file(b, ch, c)
            if len(rows) < 3: return False
            rows = front_first(rows, red)
            return rows.index(r) + 1 == ordn
        cand = cands(ordm)
        if len(cand) == 1: return {"mv": cand[0]}
    if not cand: return {"err": "Khong co nuoc di hop le khop voi: " + pm["text"]}
    return {"err": "Nuoc mo ho (can them truoc/sau): " + pm["text"]}

def play_game(text, first_red):
    """Phat lai van. -> (list nuoc (r,c,r2,c2), loi|None). Nuoc mo ho duoc giai bang cach nhin truoc (nhu Book_Tool)."""
    pms = parse_moves(text); budget = [4000]
    def chk_err(i, pm): return {"ply": i + 1, "msg": "Co dau + (chieu) nhung nuoc nay khong chieu: " + pm["text"]}
    def run(i, b, red, out):
        while i < len(pms):
            pm = pms[i]; r = resolve(b, red, pm)
            if "err" in r:
                alts = r.get("alts")
                if alts and len(alts) > 1 and budget[0] > 0:
                    ok = []; a = 0
                    while a < len(alts) and budget[0] > 0:
                        budget[0] -= 1; m2 = alts[a]; a += 1
                        b2 = [row[:] for row in b]
                        b2[m2[2]][m2[3]] = b2[m2[0]][m2[1]]; b2[m2[0]][m2[1]] = None
                        if pm.get("check") and not in_check(b2, not red): continue
                        res = run(i + 1, b2, not red, out + [m2])
                        if res[1] is None or res[1].get("amb"): ok.append(res)
                    if a < len(alts): return (out, {"amb": True, "ply": i + 1, "msg": r["err"] + " (qua nhieu kha nang can thu)"})
                    if len(ok) == 1: return ok[0]
                    return (out, {"amb": True, "ply": i + 1, "msg": r["err"] + (" (%d cach di deu hop le)" % len(ok) if len(ok) > 1 else "")})
                return (out, {"amb": bool(alts and len(alts) > 1), "ply": i + 1, "msg": r["err"]})
            m = r["mv"]; out = out + [m]
            b[m[2]][m[3]] = b[m[0]][m[1]]; b[m[0]][m[1]] = None
            if pm.get("check") and not in_check(b, not red): return (out[:-1], chk_err(i, pm))
            red = not red; i += 1
        return (out, None)
    return run(0, initial_board(), first_red, [])

# ----- ket qua / ben di truoc (nhu Book_Tool) -----
def detect_first(text):
    t = unicodedata.normalize("NFC", text).lower(); last = None
    for m in re.finditer(r"(\u0111\u1ecf|do|\u0111en|den)\s+(\u0111i|di)\s+(tr\u01b0\u1edbc|truoc)", t):
        last = m.group(1) in ("\u0111\u1ecf", "do")
    return last

def detect_result(text):
    """'R'/'B' = Do/Den thang; 'F'/'S' = ben di truoc/di sau thang; 'D' = hoa; None = chua ro."""
    t = unicodedata.normalize("NFC", text).lower(); last = None; at = -1
    for m in re.finditer(r"(\u0111\u1ecf|do|\u0111en|den)\s+(th\u1eafng|thang)", t):
        last = "R" if m.group(1) in ("\u0111\u1ecf", "do") else "B"; at = m.start()
    for m in re.finditer(r"(?:^|\s)(1/2-1/2|0\.5-0\.5|\u00bd-\u00bd|1-0|0-1)(?=\s|$)", t):
        if m.start() >= at:
            last = "F" if m.group(1) == "1-0" else ("S" if m.group(1) == "0-1" else "D"); at = m.start()
    for m in re.finditer(r"(\u7d05|\u7ea2)\u65b9?(\u52dd|\u80dc)|(\u9ed1)\u65b9?(\u52dd|\u80dc)|\u548c\u68cb|\u548c\u5c40", text):
        if m.start() >= at:
            last = "D" if m.group(0)[0] == "\u548c" else ("R" if m.group(1) else "B"); at = m.start()
    return last

NUMRES = re.compile(r"^(1-0|0-1|1/2-1/2)$")
def split_games(text):
    """Tach thanh cac van: dong ... (hoac \u2026) la dau phan cach (nhu Book_Tool); them: dong ket qua 1-0/0-1/1/2-1/2 dung rieng ket thuc 1 van,
    va moi dong '<ket qua> <nuoc>...' la mot van."""
    games = []
    for chunk in re.split(r"^\s*(?:\.{3,}|\u2026)\s*$", text, flags=re.M):
        cur = []; closed = False
        def flush():
            nonlocal cur, closed
            if any(x.strip() for x in cur): games.append("\n".join(cur).strip())
            cur = []; closed = False
        for line in chunk.splitlines():
            s = line.strip()
            if not s or s.startswith("#"): continue
            toks = s.split()
            if NUMRES.match(toks[0]) and len(toks) > 1:
                flush(); games.append(s); continue
            if closed: flush()
            cur.append(s)
            if NUMRES.match(toks[-1]): closed = True
        flush()
    return games

def read_any(fn):
    if fn.endswith(".gz"):
        with gzip.open(fn, "rt", encoding="utf-8", errors="replace") as f: return f.read()
    if fn.endswith(".zip"):
        parts = []
        with zipfile.ZipFile(fn) as z:
            for n in sorted(z.namelist()):
                if n.endswith("/"): continue
                parts.append(z.read(n).decode("utf-8", errors="replace"))
        return "\n...\n".join(parts)
    with open(fn, encoding="utf-8", errors="replace") as f: return f.read()

def run_text(files, max_games, seed, min_plies, keep_prefix, first_default_red, default_result):
    texts = []
    for fn in files: texts += split_games(read_any(fn))
    seen = set(); uniq = []
    for t in texts:
        k = re.sub(r"\s+", " ", t.lower())
        if k in seen: continue
        seen.add(k); uniq.append(t)
    dup = len(texts) - len(uniq)
    random.Random(seed).shuffle(uniq)
    ok = bad = short = cut = nores = 0; reasons = {}; wdl = {"1-0": 0, "0-1": 0, "1/2-1/2": 0}; seen_mv = set()
    for t in uniq:
        if max_games and ok >= max_games: break
        fr = detect_first(t)
        if fr is None: fr = first_default_red
        res = detect_result(t) or default_result
        if res is None: nores += 1; continue
        mv, err = play_game(t, fr)
        if err:
            key = re.sub(r":.*", "", err["msg"]).strip()
            reasons.setdefault(key, []).append("nuoc %d: %s" % (err["ply"], err["msg"]))
            if keep_prefix and len(mv) >= keep_prefix: cut += 1
            else: bad += 1; continue
        if len(mv) < max(min_plies, 1): short += 1; continue
        win_red = {"R": True, "B": False, "F": fr, "S": not fr}.get(res)
        out_res = "1/2-1/2" if res == "D" else ("1-0" if win_red else "0-1")
        line = out_res + ("" if fr else " @black") + " " + " ".join("%s%d%s%d" % (chr(97 + c1), r1, chr(97 + c2), r2) for (r1, c1, r2, c2) in mv)
        if line in seen_mv: continue
        seen_mv.add(line); print(line); ok += 1; wdl[out_res] += 1
    print("# doc %d van (bo %d van trung); chuyen duoc %d (Do thang %d, hoa %d, Den thang %d), trong do %d van bi cat tai nuoc loi/mo ho; bo han %d van (loi), %d van chua ro ket qua, %d qua ngan" %
          (len(texts), dup, ok, wdl["1-0"], wdl["1/2-1/2"], wdl["0-1"], cut, bad, nores, short), file=sys.stderr)
    for k, v in reasons.items(): print("#   loi %-34s %5d van, vd: %s" % (k[:34], len(v), v[0]), file=sys.stderr)
    return ok

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fmt", choices=["app", "iccs", "text"], default="app")
    ap.add_argument("--max-games", type=int, default=0, help="(text) so van toi da lay ngau nhien, 0 = lay het")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--min-plies", type=int, default=0, help="(text) bo van co it hon so nuoc nay")
    ap.add_argument("--keep-prefix", type=int, default=0, help="(text) van co nuoc loi/mo ho: neu da doc duoc >= so nuoc nay thi giu phan dau, 0 = bo ca van")
    ap.add_argument("--first", choices=["red", "black"], default="red", help="(text) ben di truoc neu van khong ghi 'Do/Den di truoc'")
    ap.add_argument("--default-result", choices=["none", "red", "black", "draw", "first", "second"], default="none",
                    help="(text) ket qua dung khi van khong ghi ket qua (none = bo van)")
    ap.add_argument("files", nargs="+")
    a = ap.parse_args(); ok = bad = 0
    if a.fmt == "text":
        dr = {"none": None, "red": "R", "black": "B", "draw": "D", "first": "F", "second": "S"}[a.default_result]
        n = run_text(a.files, a.max_games, a.seed, a.min_plies, a.keep_prefix, a.first == "red", dr)
        if n == 0: sys.exit(3)
        return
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
