"""bets.py <part> ... [--year 2026]: ocr.json + the strips -> bets.json, and a list of what to check by eye.
bets.py --docs <name>: bets.json -> load0.json, load1.json ... in the shape of the app's private `bets` collection (no stakes, no payouts)."""
import datetime as dt
import json
import re
import sys

import cv2
import numpy as np

from common import X1

if "--docs" in sys.argv:
    name, B = sys.argv[sys.argv.index("--docs") + 1], json.load(open("bets.json"))
    out = [dict(id=None, date=b["date"], time=None, book=None, mark=b["odds"] if re.fullmatch(r"[+-]\d+", b["odds"] or "") else None, n=len(b["legs"]), res=b["res"],
                legs=[{k: l[k] for k in ("p", "s", "sd", "l", "sp", "r")} for l in b["legs"]]) for b in B]
    for k in range(0, len(out), 100):
        json.dump(dict(imp=name, at=dt.datetime.now(dt.timezone.utc).isoformat(), label="Pikkit video, read by Claude", bets=out[k:k + 100]), open(f"load{k // 100}.json", "w"))
    sys.exit(print(len(out), "bets in", -(-len(out) // 100), "docs"))

YEAR = int(sys.argv[sys.argv.index("--year") + 1]) if "--year" in sys.argv else dt.date.today().year
parts = [a for a in sys.argv[1:] if not a.startswith("--") and not a.isdigit()]
O, PIC = json.load(open("ocr.json")), {d: cv2.imread(d + ".png") for d in parts}

# ---------- the picture: white titles, grey details, green or red amounts, a colored bar left of each parlay leg ----------
def ink(d, y0, y1, x0, x1):
    im = PIC[d][int(y0):int(y1) + 1, int(x0):int(x1) + 1].reshape(-1, 3).astype(int)
    m = im.max(1)
    return im[m >= np.percentile(m, 85)].mean(0)            # blue, green, red of the letters themselves


def color(*a):
    _, g, r = ink(*a)
    return "g" if g > r + 40 else "r" if r > g + 40 else "n"


def bar(d, y):
    im = PIC[d][int(y) - 2:int(y) + 44, 19:27].reshape(-1, 3).astype(int)
    g, r, n = ((im[:, 1] - im[:, 2]) > 45).sum(), ((im[:, 2] - im[:, 1]) > 45).sum(), (im.max(1) > 60).sum()
    return "won" if g > max(r, 20) else "lost" if r > max(g, 20) else "push" if n > 5 else None


RAW = []
for d in parts:
    T = []
    for _, y0, y1, x0, x1, t, _s in sorted([x for x in O if x[0] == d], key=lambda x: x[1] + x[2]):
        t = t.strip()
        if x0 > X1:
            k = "amount" if "$" in t and y1 - y0 > 12 else "odds"
        elif re.search(r"(boost|prefit|bo0st|free ?bet|insur)", t, re.I):
            k = "tag"
        else:
            white = min(ink(d, y0, y1, x0, x1)) > 185
            k = "title" if white and 62 < x0 < 110 else "leg" if white and 30 < x0 <= 62 else "detail"
        T.append(((y0 + y1) / 2, k, t, x0, x1, y0, y1))
    cur = None
    for ym, k, t, x0, x1, y0, y1 in T:
        if k == "title":
            if cur and not cur["legs"] and ym - cur["y"] < 34:          # a title over two lines
                cur["title"] += " " + t
                continue
            cur = dict(part=d, y=ym, title=t, sub=[], tags=[], legs=[], amount=None, color=None, odds=None)
            RAW.append(cur)
        elif k == "leg" and cur:
            if cur["legs"] and ym - cur["legs"][-1]["y"] < 34:
                cur["legs"][-1]["t"] += " " + t
            else:
                cur["legs"].append(dict(y=ym, t=t, sub=[], r=bar(d, y0)))
    for ym, k, t, x0, x1, y0, y1 in T:
        up = [b for b in RAW if b["part"] == d and b["y"] <= ym + 8]
        if k in ("title", "leg") or not up:
            continue
        b = up[-1]
        if k == "amount":
            b["amount"], b["color"] = t, color(d, y0, y1, x0, x1)
        elif k == "tag":
            b["tags"].append(t)
        elif k == "odds":
            if not b["legs"] or ym < b["legs"][0]["y"] - 14:
                b["odds"] = t
        else:
            g = [l for l in b["legs"] if l["y"] <= ym]
            (g[-1] if g else b)["sub"].append(t)

# ---------- the words: which stat, side, line, player, sport and date ----------
STAT = [(r"tripledouble", "td"), (r"1sthalf|1stquarter|2ndhalf|firstbasket|firstfieldgoal|combined|walks|singles", "other"), (r"p\+r\+a|points\+?rebounds\+?assists", "pra"),
        (r"points\+?rebounds", "pr"), (r"points\+?assists|p\+a", "pa"), (r"rebounds\+?assists|r\+a", "ra"), (r"rushrecyards|rush\+rec", "rush_rec_yds"), (r"rush(ing)?yards", "rush_yds"),
        (r"rushatt|carries", "rush_att"), (r"rec(eiving)?yards", "rec_yds"), (r"receptions", "rec"), (r"passatt", "pass_att"), (r"longpasscomp", "other"), (r"pass(ing)?yards", "pass_yds"),
        (r"passcomp", "completions"), (r"pass(ing)?(tds?|touchdowns)", "pass_td"), (r"anytimetdscorer|touchdownsscored", "atd"), (r"interceptions", "int"), (r"doubledouble", "dd"),
        (r"madethrees|threes$", "fg3"), (r"shotsontarget|shotsongoal", "sot"), (r"shots(attempted)?$", "shots"),
        (r"hits\+?runs\+?rb[il]s?|homeruns|strikeouts|hits$|stolenbases|totalbases|takedowns|sacks|firsttd|firstgoal|specials|goals?orassist|bothhalves|halftime|winner$|teamtotal|totalgoals", "other"),
        (r"anytimegoalscorer|goals$", "goals"), (r"moneyline", "ml"), (r"spread$", "spread"), (r"total$", "total"), (r"tds$", "atd"), (r"rebounds$", "reb"), (r"assists$", "ast"),
        (r"points$", "pts"), (r"steals$", "stl"), (r"blocks$", "blk")]
NFL = {"pass_yds", "rush_yds", "rec_yds", "rec", "int", "atd", "pass_td", "rush_att", "pass_att", "completions", "rush_rec_yds"}
WORDS = r"(?i)\s*·?\s*(?:Live )?(?:Rush|Receiving|Rec |Rec\.|Reception|Pass|Anytime|Touchdowns|TDs|Interceptions|Triple|Double|Made|Shots|Goals?|Rebounds|Assists|Points|PRA|P\+R\+A|P ?\+|P[RA] ?\(|RA ?\(|Steals|Blocks|Total)"


def tidy(t):                 # OCR drops the spaces: "JalenBrunson" -> "Jalen Brunson", "LaMelo" stays. Soccer's De Bruyne and Di Maria come out joined
    t = re.sub(r"(?<=[a-z\)])(?=[A-Z])", " ", t.replace("RBl", "RBI"))
    t = re.sub(r"\b(Mc|Mac|La|Le|De|Di) (?=[A-Z][a-z])", r"\1", t)
    return re.sub(r"\s+", " ", re.sub(r"\s*[·:]\s*", " · ", t)).strip(" ·-.")


def leg(t, sub, r):
    s, side, line = " ".join(sub), None, None
    m = re.match(r"^(Over|Under|O|U)\s*([\dOo]+(?:[.,]\s*[5S])?)\s*[·.:\-]*\s*(.*)$", t)
    if m and (m[1] in ("Over", "Under") or m[2][0] in "0O"):
        side, line, t = "over" if m[1][0] == "O" else "under", float(re.sub("[Oo]", "0", m[2]).replace(",", ".").replace("S", "5").replace(" ", "")), m[3]
    elif m := re.match(r"^(\d+)\+\s*[·.:\-]*\s*(.*)$", t):
        side, line, t = "over", int(m[1]) - .5, m[2]
    k = re.sub(r"[^a-z0-9+]", "", t.lower())
    st = next((c for p, c in STAT if re.search(p, k)), "other")
    if st in ("atd", "goals") and line is None:
        side, line = "over", .5
    name = tidy(t)
    if st in ("spread", "ml"):
        if m := re.match(r"^(.*?)\s*([+-]\s*\d+(?:\.5)?)?\s*[·.:\-]*\s*(?:Live)?\s*(?:Moneyline|Spread)", name):
            name, line = m[1].strip(" ·-.:"), float(m[2].replace(" ", "")) if m[2] else None
    elif st != "other":
        name = re.split(WORDS, name)[0].strip(" ·-.") or ("Game total" if st == "total" else name)
    pts = max([max(int(a), int(b)) for a, b in re.findall(r"(?<![\d/])(\d{1,3})-(\d{1,3})(?!/)", s)], default=0)
    sport = "nfl" if st in NFL else "soccer" if st in ("sot", "shots", "goals") or "3-way" in t.lower() else "nba" if st in ("reb", "fg3", "pra", "dd", "pr", "pa", "ra", "td", "blk", "stl", "pts") or pts > 75 \
        else "soccer" if st == "ast" else "mlb" if re.search("homeruns|hits|strikeouts|rbi|stolen", k) else "?"
    date = None
    if m := re.search(r"(?:FINAL|ANAL|FINA)[^\d]*([\d1IO]{1,2})[/I]([\dO]{1,2})", s):
        try:
            date = dt.date(YEAR, int(m[1].replace("O", "0").replace("I", "1")), int(m[2].replace("O", "0"))).isoformat()
        except ValueError:
            pass
    a = re.match(r"^\s*(-?[\dO]{1,3})\s*[·.\-:]?\s*(?=[A-Z])", s)
    return dict(p=name, s=st, sd=side, l=line, sp=sport, r=r, date=date, did=int(a[1].replace("O", "0")) if a and st not in ("ml", "spread", "atd", "goals") else None, raw=t, sub=s)


OUT, LOOK = [], []
for i, b in enumerate(RAW):
    m, free = re.match(r"(\d+)\s*-?\s*(Leg|Pick)", b["title"]), any("free" in t.lower() for t in b["tags"])
    res = "won" if b["color"] == "g" else "lost" if b["color"] == "r" or free else "void"
    many = bool(m) or b["title"].startswith("Round Robin")
    legs = [leg(l["t"], l["sub"], l["r"]) for l in b["legs"]] if many else [leg(b["title"], b["sub"], res)]
    if legs and all(l["r"] == "push" for l in legs):
        res = "void" if (b["amount"] or "$0.00") == "$0.00" else "cashed"
    o = dict(i=i, part=b["part"], y=int(b["y"]), res=res, odds=b["odds"], amount=b["amount"], free=free, date=max([l["date"] for l in legs if l["date"]], default=None), legs=legs)
    why = [t for t, bad in (("no amount", b["amount"] is None), (f"{len(legs)} legs read, the title says otherwise", m and int(m[1]) != len(legs)),
                            ("legs under a single", not many and b["legs"]), ("no date", o["date"] is None)) if bad]
    for l in legs:
        if l["did"] is not None and l["l"] is not None and l["r"] in ("won", "lost") and l["s"] not in ("other", "total") and ((l["did"] > l["l"]) == (l["sd"] == "over")) != (l["r"] == "won"):
            why.append(f"{l['p']} {l['s']}: marked {l['r']} but the number says otherwise (a single: cashed out early?)")
        if l["r"] is None or l["sp"] == "?":
            why.append(f"{l['p']}: " + ("no won/lost bar" if l["r"] is None else "which sport?"))
    OUT.append(o)
    if why:
        LOOK.append((i, b["part"], int(b["y"]), b["title"][:50], why))
for k, o in enumerate(OUT):                                # no date read: it sits between its neighbours (the list runs newest first)
    if not o["date"]:
        o["date"] = next((x["date"] for x in OUT[k + 1:] if x["date"]), None) or next((x["date"] for x in OUT[k::-1] if x["date"]), None)
json.dump(OUT, open("bets.json", "w"), indent=0)
print(len(OUT), "bets;", len(LOOK), "to look at (number, part, height in the strip, title, why):")
for x in LOOK:
    print("  ", *x)
print("dates out of order:", [(a["i"], a["date"], b["i"], b["date"]) for a, b in zip(OUT, OUT[1:]) if a["date"] and b["date"] and b["date"] > a["date"]])
