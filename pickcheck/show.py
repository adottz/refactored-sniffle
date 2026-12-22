"""Tonight's show: a short two-host rundown written from the board's own numbers, and its recording.

    python -m pickcheck.show --sport nba            # after a build: writes app/pro/show.json and app/pro/show.mp3
    python -m pickcheck.show --sport nfl            # app/nfl/
    python -m pickcheck.show --sport nba --text     # print the script, record nothing

Every sentence is a template filled from data.json, players.json and cards.json: nothing is invented, and a fact that isn't
there isn't said. Captions show the numbers; the spoken line says them the way people do ("three and a half").
The voices are Kokoro (an open model, Apache 2.0) run here on the CPU: free, about 20 seconds per minute of speech. Without
it the show still plays, as captions. show.json: segs[].slide says what the page draws, segs[].lines[] = {w: "a"|"b",
t: caption, s: start, e: end} in seconds of the recording.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import random
import re
import subprocess
import sys
import time
from datetime import date as Date

from .common import MARKET_AT, ROOT, norm_name

APP = {"nba": ROOT / "app" / "pro", "nfl": ROOT / "app" / "nfl"}
TTS = ROOT / "data" / "tts"
TTS_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
TTS_FILES = ("kokoro-v1.0.onnx", "voices-v1.0.bin")       # the full model: four times faster here than the compressed one
VOICE = {"a": ("am_michael", 1.13), "b": ("af_heart", 1.11)}
CALLS = 4

# ---------------------------------------------------------------- saying things
ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen "
        "eighteen nineteen").split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
ORDS = ("_ first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth "
        "sixteenth seventeenth eighteenth nineteenth twentieth").split()
SAY = {  # spoken only; captions keep the real spelling
    "Doncic": "Donchich", "Jokic": "Yokich", "Antetokounmpo": "Adetokoonbo", "Giannis": "Yahnis", "Wembanyama": "Wembanyahma",
    "Sengun": "Shengoon", "Valanciunas": "Valanchoonas", "Vucevic": "Voochevich", "Nurkic": "Nurkich", "Jusuf": "Yoosoof",
    "Bogdanovic": "Bogdanovich", "Jovic": "Yovich", "Ivica": "Eeveetsa", "Zubac": "Zoobats", "Poeltl": "Pertle", "Jakob": "Yahkob",
    "Deni": "Denny", "Avdija": "Ahvdeeya", "OG": "Oh Gee", "Anunoby": "Anoonobee", "Bitadze": "Bitahdzay", "Kel'el": "Kell-ell",
    "Risacher": "Reesashay", "Coulibaly": "Coolibahly", "Diabate": "Deeabahtay", "Traore": "Trahoray", "Achiuwa": "Uhcheewah",
    "Queta": "Kehta", "Schroder": "Shrooder", "Demin": "Dyomin", "Dieng": "Jeng", "Nickeil": "Nikeel", "Sabonis": "Sabohnis",
    "Tagovailoa": "Tungo vai loa", "Tua": "Too uh", "Amon-Ra": "Ahmon Rah", "Njigba": "In jigba", "St.": "Saint", "Jr.": "Junior",
    "76ers": "Sixers", "Nix": "Nicks", "Thybulle": "Thigh-bull", "Kolek": "Kohleck", "da": "dah", "Gobert": "Gohbair", "Bam": "Bam"}
SAY_FULL = {"Franz Wagner": "Frahnz Vahgner", "Moritz Wagner": "Moritz Vahgner"}
MONO = {"LeBron James": "LeBron", "Luka Doncic": "Luka", "Luka Dončić": "Luka", "Giannis Antetokounmpo": "Giannis",
        "Shai Gilgeous-Alexander": "Shai", "Kawhi Leonard": "Kawhi", "Stephen Curry": "Steph", "Victor Wembanyama": "Wembanyama"}
STAT = {"pts": "points", "reb": "rebounds", "ast": "assists", "fg3": "threes", "stl": "steals", "blk": "blocks", "pass_yds": "passing yards",
        "rush_yds": "rushing yards", "rec_yds": "receiving yards", "rec": "catches", "atd": "touchdowns"}
VOLW = {"pass_yds": "pass attempts", "rush_yds": "carries", "rec_yds": "targets", "rec": "targets"}


def words(n):
    n = int(n)
    if n < 0:
        return "minus " + words(-n)
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
    if n < 1000:
        return ONES[n // 100] + " hundred" + (" " + words(n % 100) if n % 100 else "")
    return words(n // 1000) + " thousand" + (" " + words(n % 1000) if n % 1000 else "")


def ordw(n):
    if n <= 20:
        return ORDS[n]
    return (TENS[n // 10] + "-" + ORDS[n % 10]) if n % 10 else TENS[n // 10][:-1] + "ieth"


def plain(s):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


class V:
    """A value with a written and a spoken form."""

    def __init__(self, t, s=None):
        self.t, self.s = str(t), str(t if s is None else s)


def Num(x, d=1):
    x = round(float(x), d)
    if x == int(x):
        return V(int(x), words(x))
    if abs(x * 2 - round(x * 2)) < 1e-9:
        return V(f"{x:g}", "a half" if x == 0.5 else f"{words(int(x))} and a half")
    return V(f"{x:g}", f"{words(int(x))} point {words(round((x - int(x)) * 10))}")


def Pct(p):
    n = round(p * 100)
    return V(f"{n}%", words(n) + " percent")


def WL(w, l):
    return V(f"{w}-{l}", f"{words(w)} and {words(l)}")


def Ord(n):
    suf = "th" if 11 <= n % 100 <= 13 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return V(f"{n}{suf}", ordw(n))


def _say_name(nm):
    return " ".join(SAY.get(w, w) for w in plain(nm).split())


def Name(full):
    return V(full, SAY_FULL.get(full) or _say_name(full))


def last(full):
    if full in MONO:
        return MONO[full]
    w = [x for x in full.split() if x not in ("Jr.", "Jr", "Sr.", "II", "III", "IV")]
    if len(w) > 2 and w[1].lower() in ("da", "de", "van", "von", "st.", "del", "le", "la"):
        return " ".join(w[1:])
    return w[-1] if w else full


def Last(full):
    return V(last(full), SAY_FULL[full].split()[-1] if full in SAY_FULL else _say_name(last(full)))


def Team(full):
    n = "Trail Blazers" if full.endswith("Trail Blazers") else full.split()[-1]
    return V("the " + n, "the " + SAY.get(n, n))


def line(w_, fmt, **kw):
    f = {k: (v if isinstance(v, V) else V(v)) for k, v in kw.items()}
    t, s = fmt, fmt
    for k, v in f.items():
        t, s = t.replace("{" + k + "}", v.t), s.replace("{" + k + "}", v.s)
    up = lambda x: re.sub(r"(^|[.!?] )([a-z])", lambda m: m.group(1) + m.group(2).upper(), x)
    return dict(w=w_, t=up(t), say=up(s))


def join(names):
    if len(names) < 2:
        return names[0] if names else V("")
    return V(", ".join(n.t for n in names[:-1]) + " and " + names[-1].t, ", ".join(n.s for n in names[:-1]) + " and " + names[-1].s)


# ---------------------------------------------------------------- the reasons, from the write-up cards
METRIC = [  # talking-point metric -> sentence; {o} the opponent, {r} "third-most" or "fourth-fewest"
    (r"missed shots per game", "{o} games have the {r} missed shots to rebound", "most", "fewest"),
    (r"missed threes per game", "{o} games have the {r} missed threes", "most", "fewest"),
    (r"offensive rebounds allowed per game", "{o} give up the {r} offensive rebounds in the league", "most", "fewest"),
    (r"(rebounds|assists|points) allowed to (guards|forwards|centers) per game", "{o} give up the {r} {m1} to {m2}", "most", "fewest"),
    (r"assists allowed per game", "{o} give up the {r} assists in the league", "most", "fewest"),
    (r"points allowed per game", "{o} give up the {r} points in the league", "most", "fewest"),
    (r"defensive rating", "{o} have the {r} defense in the league", "worst", "best"),
    (r"pace \(possessions", "{o} play at the {r} pace in the league", "fastest", "slowest"),
    (r"FG% allowed inside 10 ft", "teams finish at the rim at the {r} rate against {o}", "best", "worst"),
    (r"above-the-break 3P% allowed|3P% allowed", "teams hit threes at the {r} rate against {o}", "best", "worst"),
    (r"FG% allowed", "teams shoot the {r} percentage against {o}", "best", "worst"),
    (r"threes attempted against", "{o} give up the {r} three-point attempts", "most", "fewest"),
    (r"fast-break points allowed", "{o} give up the {r} fast-break points", "most", "fewest"),
    (r"paint points allowed", "{o} give up the {r} points in the paint", "most", "fewest"),
    (r"shots inside 10 ft allowed", "{o} give up the {r} shots at the rim", "most", "fewest"),
    (r"free throws attempted against", "{o} send teams to the line the {r}", "most", "least"),
    (r"turnovers forced per game", "{o} force the {r} turnovers", "most", "fewest"),
    (r"pass yards allowed per game", "{o} give up the {r} passing yards in the league", "most", "fewest"),
    (r"rush yards allowed per game", "{o} give up the {r} rushing yards in the league", "most", "fewest"),
    (r"yards per carry allowed", "{o} give up the {r} yards a carry", "most", "fewest"),
    (r"EPA per dropback allowed", "{o} have the {r} pass defense in the league", "worst", "best"),
    (r"pressure", "{o} pressure the quarterback the {r}", "most", "least"),
]


def _nth(r, n, hi, lo):
    """'third-most' (rank 3 of n) or 'fourth-fewest' (rank n-3)."""
    k, w = (r, hi) if r <= n / 2 else (n + 1 - r, lo)
    return V(w if k == 1 else f"{Ord(k).t}-{w}", w if k == 1 else f"{ordw(k)}-{w}")


SO = {("reb", True): ", so fewer misses to rebound", ("reb", False): ", so more misses to rebound",      # what a shooting percentage does to the stat
      ("ast", True): ", so more passes turn into assists", ("ast", False): ", so fewer passes turn into assists"}


def matchup(txt, opp, stat=None):
    m = re.match(r"opponent (.+?): (\d+)(?:st|nd|rd|th)-most of (\d+)", txt)
    if not m:
        return None
    metric, r, n = m.group(1), int(m.group(2)), int(m.group(3))
    if min(r, n + 1 - r) > n / 3:                 # middling: not worth saying
        return None
    for pat, sent, hi, lo in METRIC:
        x = re.search(pat, metric)
        if x:
            for i, g in enumerate(x.groups() or (), 1):
                sent = sent.replace("{m%d}" % i, g or "")
            if (hi, lo) == ("best", "worst") and "teams" in sent:
                sent += SO.get((stat, r <= n / 2), "")
            return dict(fmt=sent, kw=dict(o=opp, r=_nth(r, n, hi, lo)), w=2 + abs(r - (n + 1) / 2) / 8)
    return None


def reasons(r, P, g, card, over, sport, teams):
    """(for, against): facts about this pick, each with a weight. Only what the data says."""
    F, A = [], []
    put = lambda good, w, fam, fmt, **kw: (F if good else A).append(dict(w=w, fam=fam, fmt=fmt, kw=kw))
    word = "over" if over else "under"
    nm = r.get("name") or r["player"]
    s = P.get("season") or {}
    if sport == "nba" and s.get("g", 0) >= 5 and s.get("min") and r.get("min_proj"):
        d = r["min_proj"] - s["min"]
        if abs(d) >= 2:
            rot = {norm_name(x["name"]): x for x in (teams.get(r["team"]) or {}).get("rotation", [])}
            outs = [x["player"] for x in (g.get("injuries") or {}).get(r["team"], []) if x.get("player") and not x.get("gl")
                    and x["status"] in ("Out", "Doubtful") and norm_name(x["player"]) in rot and (rot[norm_name(x["player"])]["min"] or 0) >= 18
                    and norm_name(x["player"]) != norm_name(nm)]
            outs.sort(key=lambda n: -(rot[norm_name(n)]["min"] or 0))
            tail = ", with {outs} out" if d > 0 and outs else ""
            put((d > 0) == over, 3 + abs(d) / 2, "min", "{who} projects for {a} minutes, " + ("up" if d > 0 else "down") + " from {b}" + tail,
                a=Num(r["min_proj"], 0), b=Num(s["min"], 0), outs=join([Last(n) for n in outs[:2]]))
    L = [x for x in (P.get("last") or []) if x.get(r["stat"]) is not None][-10:]
    if len(L) == 10:
        h = sum((x[r["stat"]] > r["line"]) == over for x in L)
        if h >= 7 or h <= 4:
            put(h >= 7, abs(h - 5.5) * .9 + .6, "form", f"{word} that number in every one of the last {{ten}} games" if h == 10 else f"{word} that number in {{h}} of the last {{ten}}" if h
                else f"it hasn't gone {word} once in the last {{ten}}", h=Num(h, 0), ten=Num(10, 0))
    n, k = r.get("season_n") or 0, r.get("season_hits") or 0
    if n >= 10:
        k = k if over else n - k
        if k / n >= .6 or k / n <= .45:
            put(k / n >= .6, abs(k / n - .5) * 9 + 1, "form", f"{word} it in {{k}} of {{n}} games this season", k=Num(k, 0), n=Num(n, 0))
    for t, rows in (card or {}).get("sections", []):
        if not t.startswith("TALKING"):
            continue
        for a, b in rows:
            good = ("FOR" in a) == over
            m = matchup(str(b), Team(g["home_name"] if r["team"] == g["away"] else g["away_name"]), r["stat"]) if g.get("home_name") else None
            if m:
                (F if good else A).append(dict(w=m["w"], fam="opp", fmt=m["fmt"], kw=m["kw"]))
                continue
            x = re.match(r"similar (\w+) vs this opponent: (\d+)/(\d+) went over", str(b))
            if x and int(x.group(3)) >= 12:
                h, m_ = int(x.group(2)), int(x.group(3))
                h = h if over else m_ - h
                if h / m_ >= .58 or h / m_ <= .42:
                    put(h / m_ >= .58, 1.6 + abs(h / m_ - .5) * 4, "sim", "similar {pos} are {h} of {m} on this number against this defense", pos=V(x.group(1)), h=Num(h, 0), m=Num(m_, 0))
    if r.get("mean") is not None:
        d = (r["mean"] - r["line"]) * (1 if over else -1)
        put(d > 0, 1.2 if d > 0 else 2.2, "proj", "we project {m} against a line of {l}", m=Num(r["mean"]), l=Num(r["line"]))
    sp = g.get("spread_home")
    if sp is not None and abs(sp) >= 11 and over and sport == "nba":
        put(False, 1.9, "blow", "the spread is {s}, and a blowout could cut the minutes", s=Num(abs(sp)))
    def best(X):                                  # the strongest of each family, strongest family first
        out = {}
        for x in sorted(X, key=lambda z: -z["w"]):
            out.setdefault(x["fam"], x)
        return list(out.values())
    return best(F), best(A)


# ---------------------------------------------------------------- the script
def side_of(r):
    over = r["blend"] >= 0.5
    f = (lambda x: x) if over else (lambda x: 1 - x)
    return over, f(r["blend"]), f(r["market"]), f(r["model"])


def is_yes(r, paused, rule):
    over, _, k, m = side_of(r)
    return k >= MARKET_AT - 1e-9 and m >= rule - 1e-9 and (r["stat"], "over" if over else "under") not in paused


def script(data, players, cards, sport, seed=None):
    from .common import MODEL_AT
    B = data["nba"] if sport == "nba" else data["board"]
    day = Date.fromisoformat(B["date"])
    rng = random.Random(seed or f"{sport}{day}")
    pick = lambda *a: a[rng.randrange(len(a))]
    G = {g["id"]: g for g in B.get("games", [])}
    props = [r for r in B.get("props", []) if r.get("blend") is not None and r.get("market") is not None and r.get("stat") != "atd"]
    Rz = (data.get("record") or {}).get("results") or {}
    paused = {(p[1], p[2]) for p in Rz.get("paused", []) if p[0] == sport}
    segs = []
    add = lambda slide, *lines: segs.append(dict(slide=slide, lines=[x for x in lines if x]))
    yes = sorted([r for r in props if is_yes(r, paused, MODEL_AT)], key=lambda r: -side_of(r)[1])
    # 1. the open
    wd = f"{day:%A, %B} {day.day}"
    dayv = V(f"{day:%A, %B} {Ord(day.day).t}", f"{day:%A, %B} {ordw(day.day)}")
    if sport == "nfl":
        dayv = V(f"week {B.get('week')}", f"week {words(B.get('week') or 0)}")
    add(dict(k="open", day=wd, games=len(G), lines=len(props), yes=len(yes)),
        line("a", "{day}. {g} game" + ("" if len(G) == 1 else "s") + ", {n} lines, and " + ("{y} call" + ("" if len(yes) == 1 else "s") + " that made the cut." if yes else "nothing that made the cut."),
             day=dayv, g=Num(len(G), 0), n=Num(len(props), 0), y=Num(len(yes), 0)),
        line("b", pick("This is Pickcheck Tonight. To make the cut, the books and our model both have to like the same side.",
                       "This is Pickcheck Tonight. A call only makes it when the books and our model agree.")))
    # 2. last night, wins and misses alike
    L = [x for x in Rz.get("lines", []) if x[0] == sport]
    d0 = max((x[1] for x in L if x[1] < B["date"]), default=None)
    Y = [x for x in L if x[1] == d0 and x[8]]
    if len(Y) >= 3:
        w = sum(x[10] for x in Y)
        gone = (day - Date.fromisoformat(d0)).days
        when = "Last night's" if gone == 1 else f"{Date.fromisoformat(d0):%A}'s"
        wins = sorted([x for x in Y if x[10]], key=lambda x: -abs(x[9] - x[4]) / max(x[4], 2))
        miss = sorted([x for x in Y if not x[10]], key=lambda x: -abs(x[9] - x[4]) / max(x[4], 2))
        ls = [line("a", "{when} calls went {wl}.", when=when, wl=WL(w, len(Y) - w))]
        if wins:
            x = wins[0]
            ls.append(line("b", "Best of the bunch: {p}, {s} {l} {st}. The final count was {a}.", p=Name(x[2]), s=x[5], l=Num(x[4]), st=STAT.get(x[3], x[3]), a=Num(x[9], 0)))
        if miss:
            x = miss[0]
            why = ""
            if x[14] is not None and x[15] is not None and sport == "nba" and abs(x[15] - x[14]) >= 5:
                why = " We had {e} minutes, the coach gave {g}."
            ls.append(line("a", "The one that stung: {p}, {s} {l} {st}. That finished at {a}." + why, p=Name(x[2]), s=x[5], l=Num(x[4]),
                           st=STAT.get(x[3], x[3]), a=Num(x[9], 0), e=Num(x[14] or 0, 0), g=Num(x[15] or 0, 0)))
        add(dict(k="last", date=d0, w=w, l=len(Y) - w, best=[wins[0][2], wins[0][3]] if wins else None, worst=[miss[0][2], miss[0][3]] if miss else None), *ls)
    # 3. the calls
    used, chosen = set(), []
    per = {}
    for r in yes or sorted([r for r in props if side_of(r)[2] >= .5 and side_of(r)[3] >= .5], key=lambda r: -side_of(r)[1]):
        nm, gid = r.get("name") or r["player"], r.get("game_id") or r["game"]
        if nm in used or per.get(gid, 0) >= 2 or gid not in G:
            continue
        used.add(nm)
        per[gid] = per.get(gid, 0) + 1
        chosen.append(r)
        if len(chosen) == (CALLS if yes else 3):
            break
    kinds = {(k["stat"], k["side"]): k for k in Rz.get("kinds", []) if k["sport"] == sport}
    against = ["The case against: ", "What could go wrong: ", "The other side of it: ", "The worry: ", "Why it could miss: "]
    chance = ["Real chance: {p}. The books say {k}, our model says {m}.", "Call it {p}. That's {k} from the books and {m} from our model.",
              "{p}, all told. {k} from the books, {m} from our model.", "The books have it at {k}, our model at {m}. Put together, {p}.", "Real chance: {p}, with the books at {k} and our model at {m}."]
    rng.shuffle(against)
    told = set()
    openers = ["Next up", "Stay with me", "Number {n}", "Then there's this one", "Keep going"]
    rng.shuffle(openers)
    for i, r in enumerate(chosen):
        over, p, k, m = side_of(r)
        nm, g = r.get("name") or r["player"], G[r["game_id"]]
        opp = Team(g["home_name"] if r["team"] == g["away"] else g["away_name"])
        P = players.get(str(r.get("pid"))) or {}
        F, A = reasons(r, P, g, cards.get(f"{nm}|{r['stat']}"), over, sport, B.get("teams") or {})
        who = Last(nm)
        o = (pick("First up", "We start here") if i == 0 else "And the last one" if i == len(chosen) - 1 and i else openers[(i - 1) % len(openers)])
        o = o.replace("{n}", words(i + 1))
        ls = [line("a", o + ": {p}. {s} {l} {st}, " + ("at home against" if r.get("home") else "on the road against") + " {o}.", p=Name(nm),
                   s="Over" if over else "Under", l=Num(r["line"]), st=STAT.get(r["stat"], r["stat"]), o=opp),
              line("b", chance[i % len(chance)], p=Pct(p), k=Pct(k), m=Pct(m))]
        good = F[:2]
        for j, x in enumerate(good):
            ls.append(line("a" if j == 0 else "b", x["fmt"][0].upper() + x["fmt"][1:] + ".", who=who, **{a: b for a, b in x["kw"].items()}))
        if A:
            x = A[0]
            ls.append(line("b" if len(good) == 1 else "a", against[i % len(against)] + x["fmt"] + ".", who=who, **{a: b for a, b in x["kw"].items()}))
        q = max(r.get("q") or [], key=lambda z: abs(z["p"] - r["blend"]), default=None)
        if q and abs(q["p"] - r["blend"]) >= .03:
            ls.append(line("b", "Watch {q}, who's questionable. Without him this moves to {p}.".replace("him", "{q2}"), q=Name(q["name"]), q2=Last(q["name"]), p=Pct(q["p"] if over else 1 - q["p"])))
        kd = kinds.get((r["stat"], "over" if over else "under"))
        if kd and kd["yes_n"] >= 12 and (r["stat"], over) not in told:
            told.add((r["stat"], over))
            ls.append(line("b" if len(ls) % 2 else "a", "Calls like this one are {wl} so far.", wl=WL(kd["yes_hit"], kd["yes_n"] - kd["yes_hit"])))
        add(dict(k="call", i=i + 1, n=len(chosen), player=nm, stat=r["stat"], side="over" if over else "under", line=r["line"], yes=bool(yes)), *ls)
    # 3b. the biggest names on the board: their best line, call or no call
    big = {"pts": 28, "reb": 11.5, "ast": 9} if sport == "nba" else {"pass_yds": 275}      # a star's line; some nights have no points lines
    stars, seen = [], set(used)
    for r in sorted([r for r in props if r["stat"] in big and r.get("game_id") in G], key=lambda r: -r["line"] / big[r["stat"]]):
        nm = r.get("name") or r["player"]
        if nm not in seen and len(stars) < 2:
            seen.add(nm)
            stars.append(r)
    ls = []
    for j, s0 in enumerate(stars):
        nm = s0.get("name") or s0["player"]
        mine = sorted([r for r in props if (r.get("name") or r["player"]) == nm], key=lambda r: -side_of(r)[1])
        r = next((x for x in mine if is_yes(x, paused, MODEL_AT)), mine[0])
        over, p, k, m = side_of(r)
        y = is_yes(r, paused, MODEL_AT)
        ls.append(line("ab"[j % 2], ("And the big names. " if j == 0 else "") + "{p}: " + ("the call is {s} {l} {st}, {c}." if y else "no call. The closest is {s} {l} {st}, at {c}."),
                       p=Name(nm), s="over" if over else "under", l=Num(r["line"]), st=STAT.get(r["stat"], r["stat"]), c=Pct(p)))
        used.add(nm)
    if ls:
        add(dict(k="stars", who=[[r.get("name") or r["player"], r["stat"]] for r in stars]), *ls)
    # 4. what the coaches said (reporter notes, quotes only as the sources printed them)
    for g in G.values():
        for c in ((g.get("reporter") or {}).get("coach") or []):
            if c.get("quote") and c.get("who") and 20 <= len(c["quote"]) <= 170 and not any(x["slide"]["k"] == "coach" for x in segs):
                nm = c["who"].split(",")[0]
                q = c["quote"].strip().rstrip(".")
                add(dict(k="coach", game=g["id"], team=c.get("team"), who=c["who"], quote=c["quote"], source=c.get("source"), time=c.get("time")),
                    line("a", "From the coaches. {w}, in {src}: \"" + q + ".\"", w=Name(nm), src=c.get("source") or "the local paper"))
    # 5. the pass
    gap = [r for r in props if abs(r["model"] - r["market"]) >= .10 and not is_yes(r, paused, MODEL_AT) and r.get("game_id") in G and (r.get("name") or r["player"]) not in used]
    BS = ((data.get("record") or {}).get("by_sport") or {}).get(sport) or {}
    if gap and BS.get("gap_n", 0) >= 30:
        big = {k: v for k, v in (("pts", 14), ("reb", 6), ("ast", 5), ("pass_yds", 200), ("rec_yds", 45), ("rush_yds", 45), ("rec", 4))}
        r = max(gap, key=lambda r: min(r["line"] / big.get(r["stat"], 10), 2) + abs(r["model"] - r["market"]) * 4)
        over = r["model"] > r["market"]
        f = (lambda x: x) if over else (lambda x: 1 - x)
        nm = r.get("name") or r["player"]
        add(dict(k="pass", player=nm, stat=r["stat"], side="over" if over else "under", line=r["line"], won=BS["gap_model_won"], n=BS["gap_n"]),
            line("a", "Now one we're not touching: {p}, {s} {l} {st}. Our model says {m}. The books say {k}.", p=Name(nm), s="over" if over else "under", l=Num(r["line"]),
                 st=STAT.get(r["stat"], r["stat"]), m=Pct(f(r["model"])), k=Pct(f(r["market"]))),
            line("b", "When we're ten points apart like that, our side has won {w} of {n}. The books know something we don't. Pass.", w=Num(BS["gap_model_won"], 0), n=Num(BS["gap_n"], 0)))
    # 6. stacking
    if len(chosen) >= 3 and yes:
        ps = [side_of(r)[1] for r in chosen]
        two = next(((a, b) for i, a in enumerate(chosen) for b in chosen[i + 1:] if a["game_id"] != b["game_id"]), None)
        al = 1.0
        for p in ps:
            al *= p
        p2 = side_of(two[0])[1] * side_of(two[1])[1] if two else None
        add(dict(k="slip", all=round(al, 4), two=round(p2, 4) if p2 else None, n=len(chosen), names=[r.get("name") or r["player"] for r in chosen]),
            line("a", "Thinking about stacking them? All {n} hit together about {a} of the time.", n=Num(len(chosen), 0), a=Pct(al)),
            line("b", "Two of them, about {p}. Every leg you add makes the slip harder, never safer.", p=Pct(p2)) if p2 else None)
    # 7. out
    add(dict(k="end"),
        line("a", pick("That's the board. Injury news moves these numbers, so look again before tip.", "That's the show. Lineups change late, so check the app again before tip.") if sport == "nba"
             else "That's the board. Inactives come out ninety minutes before kickoff, so check again then."),
        line("b", pick("Play small, and have fun with it.", "Keep it small, keep it fun.")))
    return segs


def city(full):
    n = "Trail Blazers" if full.endswith("Trail Blazers") else full.split()[-1]
    return V(full[: -len(n)].strip() or full)


def script_week(data):
    """The football week ahead, for the days before player lines: mismatches, quarterback changes, coaches, totals, wind."""
    B = data["board"]
    G, T_ = B["games"], B.get("teams") or {}
    rng = random.Random(f"nflweek{B.get('week')}{B['date']}")
    pick = lambda *a: a[rng.randrange(len(a))]
    segs = []
    add = lambda slide, *lines: segs.append(dict(slide=slide, lines=[x for x in lines if x]))
    nick = lambda g, t: Team(g["home_name"] if t == g["home"] else g["away_name"])
    now = time.strftime("%Y-%m-%dT%H:%M", time.gmtime())
    up = [g for g in G if str(g.get("start") or "9") > now] or G
    f = min(up, key=lambda g: str(g.get("start") or "9"))
    day = {"Mon": "Monday", "Tue": "Tuesday", "Wed": "Wednesday", "Thu": "Thursday", "Fri": "Friday", "Sat": "Saturday", "Sun": "Sunday"}.get(str(f.get("when", ""))[:3], "")
    add(dict(k="open", day=f"Week {B['week']}", games=len(up), lines=0, yes=0, qbs=[[g["away"], g["home"]] for g in up[:3]]),
        line("a", "Week {w}. {n} games, starting with {a} at {h}, " + day + ".", w=Num(B["week"], 0), n=Num(len(up), 0), a=nick(f, f["away"]), h=nick(f, f["home"])),
        line("b", "This is Pickcheck, the week ahead. Player lines land on game day. Here's what matters before then."))
    # mismatches: an offense's rank against the defense it faces, with the quarterback who's expected
    M = []
    for g in up:
        for o, d in ((g["away"], g["home"]), (g["home"], g["away"])):
            U = g.get("units") or {}
            for key, lab in (("epa_pass", "pass"), ("epa_rush", "run")):
                x, y = ((U.get(o) or {}).get("off") or {}).get(key), ((U.get(d) or {}).get("deff") or {}).get(key)
                if not x or not y or not x[1] or not y[1]:
                    continue
                q = (U.get(o) or {}).get("qb") if lab == "pass" else None
                a = q["rank"] if q else x[1]
                M.append(dict(g=g, o=o, d=d, lab=lab, a=a, b=y[1], gap=y[1] - a, qb=bool(q)))
    good = sorted([m for m in M if m["gap"] >= 12 and m["a"] <= 16], key=lambda m: -m["gap"])[:2]
    bad = sorted([m for m in M if m["gap"] <= -12 and m["b"] <= 16], key=lambda m: m["gap"])[:1]
    for i, m in enumerate(good + bad):
        g, rot = m["g"], (T_.get(m["o"]) or {}).get("rotation") or []
        on = [p for p in rot if (p.get("min5") or 0) >= 3 and p.get("status") not in ("Out", "Doubtful")]
        k = "rush_att" if m["lab"] == "run" else "tgt"
        who = max(on, key=lambda p: p.get(k) or 0, default=None)
        qb = (g.get("qbs") or {}).get(m["o"]) if m["lab"] == "pass" else None
        tail = [x for x in (qb, who and who["name"]) if x]
        ok = m["gap"] > 0
        add(dict(k="mm", game=g["id"], o=m["o"], d=m["d"], lab=m["lab"], a=m["a"], b=m["b"], good=ok, who=tail[-1] if tail else None, no=who.get("no") if who else None),
            line("a", (pick("Best spot of the week: ", "Circle this one: ") if i == 0 else "Also worth knowing: " if ok else "Now the tough one: ") + "{o} on the ground against {d}." if m["lab"] == "run"
                 else (pick("Best spot of the week: ", "Circle this one: ") if i == 0 else "Also worth knowing: " if ok else "Now the tough one: ") + "{o} throwing against {d}.", o=nick(g, m["o"]), d=nick(g, m["d"])),
            line("b", ("The " + ("run" if m["lab"] == "run" else "pass") + " game ranks {a}. The defense across from it ranks {b}."), a=Ord(m["a"]), b=V("last", "last") if m["b"] == 32 else Ord(m["b"])),
            line("a", ("That runs through {w}." if ok else "That's a hard spot for {w}."), w=join([Name(n) for n in tail])) if tail else None)
    # who the coaches have named, and who the beat expects (reporter notes)
    S = [(g, t, q) for g in up for t, q in (g.get("qb_said") or {}).items() if (g.get("qbs") or {}).get(t)]
    S.sort(key=lambda z: not z[2].get("sure"))
    if S:
        ls = []
        for i, (g, t, q) in enumerate(S[:5]):
            fmt = q.get("say") or ("{q} starts for {t}." if q.get("sure") else "{t} haven't named a quarterback yet. {q} is expected.")
            x = line("ab"[i % 2], ("Quarterback news. " if i == 0 else "") + fmt, q=Name(g["qbs"][t]), t=nick(g, t))
            if q.get("say"):                      # a written line: say the names in it the way they're said
                x["say"] = " ".join(SAY.get(w.rstrip(".,'"), w) if w.rstrip(".,'") in SAY else w for w in plain(x["t"]).split())
            ls.append(x)
        add(dict(k="qbn", rows=[[t, g["qbs"][t], bool(q.get("sure")), (g.get("qb_no") or {}).get(t)] for g, t, q in S[:5]]), *ls)
    # quarterback changes that move a passing game's rank
    Q = []
    for g in up:
        for t in (g["away"], g["home"]):
            q = ((g.get("units") or {}).get(t) or {}).get("qb")
            season = (((g.get("units") or {}).get(t) or {}).get("off") or {}).get("epa_pass")
            if q and q.get("name") and season and season[1] and abs(q["rank"] - season[1]) >= 6 and q.get("main") and q["main"] != q["name"]:
                Q.append((abs(q["rank"] - season[1]), g, t, q, season[1]))
    Q.sort(key=lambda z: -z[0])
    if Q:
        ls = [line("ab"[(i + 1) % 2], ("What a new quarterback does to a ranking. " if i == 0 else "") + "{t} rank {s} in passing this season, but most of that was {m}. With {q}, call it about {r}.",
                   t=nick(g, t), s=Ord(s), m=Name(q["main"]), q=Name(q["name"]), r=Ord(q["rank"])) for i, (_, g, t, q, s) in enumerate(Q[:3])]
        add(dict(k="qb", rows=[[t, q["name"], s, q["rank"], (g.get("qb_no") or {}).get(t)] for _, g, t, q, s in Q[:3]]), *ls)
    n = 0
    for g in up:
        for c in ((g.get("reporter") or {}).get("coach") or []):
            if n < 2 and c.get("quote") and c.get("who") and 20 <= len(c["quote"]) <= 170:
                n += 1
                q = c["quote"].strip().rstrip(".")
                q = q[0].upper() + q[1:]
                add(dict(k="coach", game=g["id"], team=c.get("team"), who=c["who"], quote=c["quote"], source=c.get("source"), time=c.get("time")),
                    line("a" if n % 2 else "b", ("From the coaches. " if n == 1 else "And ") + "{w}, in {src}: \"" + q + ".\"", w=Name(c["who"].split(",")[0]), src=(c.get("source") or "the local paper").split(";")[0]))
    tot = sorted([g for g in up if g.get("total")], key=lambda g: g["total"])
    if len(tot) >= 4:
        lo, hi = tot[0], tot[-1]
        wind = max([g for g in up if (g.get("wind") or 0) >= 12], key=lambda g: g["wind"], default=None)
        add(dict(k="tot", hi=[hi["away"], hi["home"], hi["total"]], lo=[lo["away"], lo["home"], lo["total"]], wind=[wind["away"], wind["home"], wind["wind"]] if wind else None),
            line("a", "The books expect the most points in {a} at {h}: {t}.", a=nick(hi, hi["away"]), h=nick(hi, hi["home"]), t=Num(hi["total"])),
            line("b", "The fewest, {a} at {h}: {t}." + (" And watch the wind at {wh}, {w} miles an hour." if wind else ""), a=nick(lo, lo["away"]), h=nick(lo, lo["home"]), t=Num(lo["total"]),
                 wh=nick(wind, wind["home"]) if wind else V(""), w=Num(wind["wind"], 0) if wind else V("")))
    add(dict(k="end"), line("a", "That's the week ahead. Lines come in the morning of each game day."), line("b", pick("See you then.", "Keep it small, keep it fun.")))
    return segs


# ---------------------------------------------------------------- the recording
def _model():
    from .common import download
    TTS.mkdir(parents=True, exist_ok=True)
    for f in TTS_FILES:
        if not (TTS / f).exists():
            download(TTS_URL + f, TTS / f, None)
    from kokoro_onnx import Kokoro
    return Kokoro(str(TTS / TTS_FILES[0]), str(TTS / TTS_FILES[1]))


def _speak(job):
    """One worker's share of the lines -> [(index, samples)]."""
    k = _model()
    out = []
    for i, who, say in job:
        v, sp = VOICE[who]
        a, sr = k.create(say, voice=v, speed=sp, lang="en-us")
        out.append((i, a, sr))
    return out


def _sting(sr, notes=(261.6, 329.6, 392.0, 523.3), step=0.11, tail=0.9, gain=0.10):
    """The show's little organ run (made here, not a recording of anything)."""
    import numpy as np
    n = int(sr * (step * len(notes) + tail))
    y = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(notes):
        s = int(i * step * sr)
        t = np.arange(n - s) / sr
        tone = sum(np.sin(2 * np.pi * f * h * t) * a for h, a in ((1, 1), (2, .5), (3, .22), (4, .1)))
        y[s:] += (tone * np.minimum(t / .008, 1) * np.exp(-t * (3.2 if i < len(notes) - 1 else 2.6))).astype(np.float32)
    return y / max(abs(y).max(), 1e-6) * gain


def record(segs, out, log=print, workers=1):
    """Speak every line, join them, write the mp3 and put each line's start and end on it. -> seconds"""
    import numpy as np
    import soundfile as sf
    from concurrent.futures import ProcessPoolExecutor
    t0 = time.time()
    L = [(i, x["w"], x["say"]) for i, x in enumerate(x for s in segs for x in s["lines"])]
    L.sort(key=lambda z: -len(z[2]))                                  # longest first, dealt out evenly
    jobs = [L[k::workers] for k in range(workers)]
    if workers == 1:
        res = _speak(jobs[0])
    else:
        _model()                                                      # download once, before the workers start
        with ProcessPoolExecutor(workers) as ex:
            res = [x for r in ex.map(_speak, jobs) for x in r]
    sr = res[0][2]
    wav = {i: a for i, a, _ in res}
    buf, at, i = [_sting(sr)], 0.0, 0
    at = len(buf[0]) / sr
    hush = lambda s: np.zeros(int(sr * s), dtype=np.float32)
    for n, s in enumerate(segs):
        if n:
            blip = _sting(sr, (392.0, 523.3), .07, .22, .035)
            buf += [hush(.22), blip, hush(.05)]
            at += .27 + len(blip) / sr
        s["s"] = round(at, 2)
        for j, x in enumerate(s["lines"]):
            if j:
                buf.append(hush(.2))
                at += .2
            a = wav[i].astype(np.float32)
            a = a / max(abs(a).max(), 1e-6) * .82
            x["s"] = round(at, 2)
            at += len(a) / sr
            x["e"] = round(at, 2)
            buf.append(a)
            i += 1
        s["e"] = round(at, 2)
    buf.append(hush(.5))
    tmp, new = out.with_suffix(".wav"), out.with_suffix(".new.mp3")
    sf.write(tmp, np.concatenate(buf), sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", "24000", "-ac", "1",
                    "-c:a", "libmp3lame", "-b:a", "56k", str(new)], check=True)
    new.replace(out)                          # only a finished recording takes the old one's place
    tmp.unlink()
    log(f"show: {at:.0f}s of speech recorded in {time.time() - t0:.0f}s ({out.stat().st_size / 1024:.0f} KB)")
    return round(at, 1)


def captions(segs):
    """No recording: pace the captions by their length, so the show still runs."""
    at = 0.6
    for s in segs:
        s["s"] = round(at, 2)
        for x in s["lines"]:
            x["s"] = round(at, 2)
            at += max(1.8, len(x["say"].split()) / 2.7 + .5)
            x["e"] = round(at, 2)
        s["e"] = round(at, 2)
        at += .5
    return round(at, 1)


def write(sport="nba", audio=True, log=print):
    D = APP[sport]
    load = lambda f: json.loads((D / f).read_text())
    data = load("data.json")
    B = data["nba"] if sport == "nba" else data["board"]
    segs = script(data, load("players.json").get("nba") or {}, load("cards.json").get("nba") or {}, sport) if B.get("props") else script_week(data) if sport == "nfl" else []
    mp3, out = D / "show.mp3", D / "show.json"
    if not segs:
        out.write_text(json.dumps(dict(date=B["date"], segs=[])))
        return segs, False
    sig = hashlib.sha1("|".join(x["say"] for s in segs for x in s["lines"]).encode()).hexdigest()[:16]
    try:                                       # the same words as the last recording: keep it
        old = json.loads(out.read_text())
        if old.get("sig") == sig and old.get("audio") and mp3.exists() and mp3.stat().st_size > 5000 * (old.get("dur") or 0):
            out.write_text(json.dumps(dict(old, date=B["date"], built_et=data.get("built_et")), separators=(",", ":")))
            log("show: the script hasn't changed, so the last recording stands")
            return segs, True
    except (OSError, ValueError):
        pass
    dur, ok = None, False
    if audio:
        try:
            dur, ok = record(segs, mp3, log), True
        except (Exception, SystemExit) as e:                          # the show still plays as captions
            log(f"show: no recording this time ({type(e).__name__}: {str(e)[:140]}); captions only")
    if dur is None:
        dur = captions(segs)
    for s in segs:
        for x in s["lines"]:
            x.pop("say", None)
    out.write_text(json.dumps(dict(date=B["date"], built_et=data.get("built_et"), dur=dur, audio="show.mp3" if ok else None, sig=sig, segs=segs), separators=(",", ":")))
    return segs, ok


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", default="nba", choices=sorted(APP))
    ap.add_argument("--text", action="store_true", help="print the script; record nothing and write nothing")
    ap.add_argument("--no-audio", action="store_true", help="captions only")
    a = ap.parse_args(argv)
    if a.text:
        D = APP[a.sport]
        load = lambda f: json.loads((D / f).read_text())
        data = load("data.json")
        for s in (script(data, load("players.json").get("nba") or {}, load("cards.json").get("nba") or {}, a.sport) if (data["nba"] if a.sport == "nba" else data["board"]).get("props") else script_week(data)):
            print(f"\n[{s['slide']['k']}]")
            for x in s["lines"]:
                print(f"  {x['w'].upper()}: {x['t']}" + (f"\n     ({x['say']})" if x["say"] != x["t"] else ""))
        return 0
    write(a.sport, audio=not a.no_audio)
    return 0


if __name__ == "__main__":
    sys.exit(main())
