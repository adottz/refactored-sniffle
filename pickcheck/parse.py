"""Free-text pick -> structured pick dict.

Examples it understands:
  "Lions -3 vs Bears"            nfl spread          "DET ML"                     moneyline
  "Bears/Lions over 47.5"        game total          "Lions team total over 24.5" team total
  "Gibbs over 85.5 rushing yards" player prop        "Amon-Ra anytime TD"         anytime TD
  "Jokic over 27.5 points"       nba prop            "Knicks -4.5"                nba spread
  "Matthews over 3.5 shots"      nhl prop            "Arsenal to win" / "Arsenal v Chelsea over 2.5" / "BTTS yes" soccer
When the text is ambiguous the caller passes sport= explicitly.
"""
from __future__ import annotations

import re

from . import teams as T

# stat words -> (sport hint, stat key). Longest phrases first.
STATS = [
    # soccer (player): checked first so "shots on target" isn't read as hockey shots
    ("shots on target", "soccer", "sot"), ("anytime goalscorer", "soccer", "goal"),
    # NFL
    ("passing attempts", "nfl", "pass_att"), ("pass attempts", "nfl", "pass_att"), ("pass atts", "nfl", "pass_att"), ("pass att", "nfl", "pass_att"),
    ("pass completions", "nfl", "completions"), ("passing completions", "nfl", "completions"), ("completions", "nfl", "completions"),
    ("rushing attempts", "nfl", "rush_att"), ("rush attempts", "nfl", "rush_att"), ("rush atts", "nfl", "rush_att"), ("rush att", "nfl", "rush_att"),
    ("carries", "nfl", "rush_att"),
    ("passing yards", "nfl", "pass_yds"), ("pass yds", "nfl", "pass_yds"), ("pass yards", "nfl", "pass_yds"),
    ("rushing yards", "nfl", "rush_yds"), ("rush yds", "nfl", "rush_yds"), ("rush yards", "nfl", "rush_yds"),
    ("receiving yards", "nfl", "rec_yds"), ("rec yds", "nfl", "rec_yds"), ("rec yards", "nfl", "rec_yds"),
    ("receptions", "nfl", "rec"), ("catches", "nfl", "rec"),
    ("anytime td", "nfl", "atd"), ("anytime touchdown", "nfl", "atd"), ("anytime scorer", "nfl", "atd"), ("td", "nfl", "atd"),
    ("touchdown", "nfl", "atd"),
    # NBA
    ("points rebounds assists", "nba", "pra"), ("pts reb ast", "nba", "pra"), ("pra", "nba", "pra"),
    ("points rebounds", "nba", "pr"), ("pts reb", "nba", "pr"), ("p r", "nba", "pr"),
    ("points assists", "nba", "pa"), ("pts ast", "nba", "pa"), ("rebounds assists", "nba", "ra"), ("reb ast", "nba", "ra"), ("r a", "nba", "ra"),
    ("threes", "nba", "fg3"), ("3pm", "nba", "fg3"), ("3 pointers", "nba", "fg3"), ("three pointers", "nba", "fg3"), ("3s", "nba", "fg3"),
    ("rebounds", "nba", "reb"), ("boards", "nba", "reb"), ("reb", "nba", "reb"), ("assists", "nba", "ast"), ("ast", "nba", "ast"),
    ("points", "nba", "pts"), ("pts", "nba", "pts"),
    # NHL
    ("shots on goal", "nhl", "sog"), ("sog", "nhl", "sog"), ("shots", "nhl", "sog"), ("saves", "nhl", "saves"),
    ("anytime goal", "nhl", "goal"), ("goals", "nhl", "goal"), ("goal", "nhl", "goal"),
    # MLB
    ("total bases", "mlb", "tb"), ("strikeouts", "mlb", "k"), ("ks", "mlb", "k"), ("hits", "mlb", "hits"), ("hit", "mlb", "hits"),
    ("home run", "mlb", "hr"), ("hr", "mlb", "hr"),
]
SOCCER_STAT = [("shots on target", "sot"), ("sot", "sot"), ("corners", "corners"), ("corner", "corners"), ("cards", "cards"), ("card", "cards"),
               ("bookings", "cards"), ("booking", "cards"), ("shots", "shots")]
# soccer player props (Premier League): (phrase, market, soccer-only wording?)
SOCCER_PROP = [("anytime goalscorer", "goal", True), ("anytime goal scorer", "goal", True), ("goal or assist", "goal_or_assist", True),
               ("score or assist", "goal_or_assist", True), ("goal/assist", "goal_or_assist", True), ("g/a", "goal_or_assist", True),
               ("g+a", "goal_or_assist", True), ("to score 2", "goal2", True), ("score 2+", "goal2", True), ("2+ goals", "goal2", False),
               ("brace", "goal2", True), ("to be carded", "card", True), ("to be booked", "card", True), ("carded", "card", True),
               ("booked", "card", True), ("to assist", "assist", True), ("anytime assist", "assist", True), ("goalscorer", "goal", True),
               ("to score", "goal", False), ("anytime scorer", "goal", False), ("anytime goal", "goal", False), ("assists", "assist", False), ("assist", "assist", False),
               ("cards", "card", False), ("card", "card", False), ("goals", "goal", False), ("goal", "goal", False)]
SOCCER_WORDS = re.compile(r"\b(btts|both teams to score|draw|double chance|dnb|draw no bet|fc|united|city|v|vs\.?)\b", re.I)


def _num(s):
    return float(s)


def detect_sport(text):
    found = {lg: T.scan(lg, text) for lg in T.LEAGUES}
    hits = {lg: v for lg, v in found.items() if v}
    if len(hits) == 1:
        return next(iter(hits))
    if len(hits) > 1:
        # prefer the league where two teams match (a game), else the one with the longest match
        two = [lg for lg, v in hits.items() if len(v) >= 2]
        if len(two) == 1:
            return two[0]
        return None
    return None


def parse(text: str, sport: str | None = None) -> dict:
    raw = text.strip()
    t = " " + re.sub(r"\s+", " ", raw.lower()) + " "
    out = dict(text=raw)
    m = re.match(r"^\s*(nfl|nba|nhl|mlb|soccer|epl)\b[:\s]*", raw, re.I)
    if m:
        sport = sport or m.group(1).lower().replace("epl", "soccer")
        raw = raw[m.end():]
        t = " " + re.sub(r"\s+", " ", raw.lower()) + " "
    # ---- soccer stat markets (corners, cards, shots, shots on target) for a match or a team
    nums = re.findall(r"(?:(?<![\w.])|(?<=\b[oOuU]))([+-]?\d+(?:\.\d+)?)(\+)?", raw)
    sst = next((key for phr, key in SOCCER_STAT if re.search(rf"(?<![a-z]){phr}(?![a-z])", t)), None)
    if sst and sport in (None, "soccer"):
        rest = re.sub(rf"(?i)\b({'|'.join(p for p, _ in SOCCER_STAT)})\b", " ", raw)
        two = re.search(r"\b(v|vs)\b", t)
        lvl = 3 if two else _soccer_team(rest, level=True)
        who = None if (two or lvl == 3) else _who(_prop_name(rest))
        if who == "soccer":                       # a Premier League player's cards / shots, not a team's
            plus = re.search(r"(\d+)\+", raw)
            vals = [float(n) for n, _ in nums]
            line_ = float(plus.group(1)) - 0.5 if plus else (vals[0] if vals else 0.5)
            no = re.search(r"\b(no|not|under|u)\b|\bu\d", t) is not None
            return dict(out, sport="soccer", market="prop", player=_prop_name(rest), stat={"cards": "card"}.get(sst, sst),
                        side="under" if no else "over", line=line_)
        if two or lvl >= 2 or (lvl == 1 and who is None):
            sd = re.search(r"\b(over|under|o|u)\s*\d", t)
            side_ = "under" if re.search(r"\b(under|u)\s*\d|\bunder\b", t) else "over"
            sign = re.search(r"(?<![\w.])([+-]\d+(?:\.\d+)?)", raw)
            line_ = float(sign.group(1)) if sign and not sd else (float(nums[-1][0]) if nums else None)
            kind = "handicap" if (sign and not sd) else ("team_total" if (not two or re.search(r"\bteam\b", t)) else "total")
            parts = re.split(r"\s+(?:v|vs\.?|@|against)\s+", rest, maxsplit=1, flags=re.I)
            clean = lambda x: re.sub(r"\s+", " ", re.sub(r"(?i)\b(over|under|o|u|team|total|handicap)\b|[+-]?\d+(\.\d+)?", " ", x)).strip(" -/")
            team = clean(parts[0]); opp = clean(parts[1]) if len(parts) > 1 else None
            if kind == "team_total" and two and re.search(r"\bteam\b", t) is None:
                kind = "total"
            return dict(out, sport="soccer", market="stat", stat=sst, kind=kind, team=team, opp=opp, side=side_, line=line_)
    # ---- soccer player props (Premier League): soccer-only wording, or a Premier League name with goal / assist / card wording
    tt = t.replace("/", " / ").replace("g / a", "g/a").replace("goal / assist", "goal/assist")
    spk = next(((phr, key, only) for phr, key, only in SOCCER_PROP if re.search(rf"(?<![a-z]){re.escape(phr)}(?![a-z])", tt)), None)
    if spk and sport in (None, "soccer") and not re.search(r"\b(td|tds|touchdowns?|nhl|hockey)\b", t):
        phr, key, only = spk
        name = _prop_name(raw)
        vals = [float(n) for n, _ in nums]
        nba_like = key == "assist" and any(v > 0.5 for v in vals)          # "over 6.5 assists" is basketball
        who = None if (sport == "soccer" or only or nba_like or not name) else _who(name)
        if who == "both" and sport is None:
            return dict(out, error=f"'{name}' is the name of both an NHL and a Premier League player: start the pick with nhl or epl.")
        if name and not nba_like and (sport == "soccer" or only or who == "soccer"):
            plus = re.search(r"(\d+)\+", raw)
            line_ = 1.5 if key == "goal2" else (float(plus.group(1)) - 0.5 if plus else (vals[0] if vals else 0.5))
            if key == "goal" and line_ >= 1:
                key = "goal2"
            no = re.search(r"\b(no|not|under|u)\b", t) is not None
            return dict(out, sport="soccer", market="prop", player=name, stat=key, side="under" if no else "over", line=line_)
    # ---- player-prop stat keyword?
    stat = None
    for phrase, sp, key in STATS:
        if re.search(rf"(?<![a-z]){re.escape(phrase)}(?![a-z])", re.sub(r"\s+", " ", re.sub(r"[+/&]", " ", t))):
            stat = (sp, key, phrase)
            break
    side = None
    if re.search(r"\b(over|o)\s*\d", t) or re.search(r"\bover\b", t):
        side = "over"
    if re.search(r"\b(under|u)\s*\d", t) or re.search(r"\bunder\b", t):
        side = "under"
    nums = re.findall(r"(?:(?<![\w.])|(?<=\b[oOuU]))([+-]?\d+(?:\.\d+)?)(\+)?", raw)
    # ---- soccer-only markets
    if sport == "soccer" or (sport is None and re.search(r"\b(btts|both teams to score|draw no bet|double chance|draw)\b", t)):
        return dict(out, sport="soccer", **_soccer(raw, t, side, nums))
    if stat and stat[1] not in ("atd", "goal") and side is None and not any(p for _, p in nums if p):
        stat = None if not re.search(r"\d", t) else stat
    if stat:
        sp, key, phrase = stat
        sport = sport or sp
        if key in ("pts",) and sport == "nhl":
            key = "points"
        if key == "goal" and sport == "soccer":
            pass
        line = None
        plus = re.search(r"(\d+)\+", raw)
        if plus and side is None:
            side, line = "over", float(plus.group(1)) - 0.5
        elif nums:
            line = float(nums[0][0])
        if key in ("atd", "goal") and line is None:
            side, line = "over", 0.5
        if key in ("hr",) and line is None:
            side, line = "over", 0.5
        if key == "atd" and re.search(r"\bpass(ing)?\s*(td|tds|touchdowns?)\b", t):
            return dict(out, sport="nfl", error="Passing touchdowns aren't modeled (NFL props: passing, rushing and receiving yards, receptions, pass attempts, completions, rushing attempts, anytime TD).")
        prx = r"[\s+/&]*".join(map(re.escape, phrase.split()))
        name = re.sub(rf"(?i)\b({prx}|over|under|o|u|anytime|to score)\b", " ", raw)
        name = re.sub(r"(?i)\b[ou](?=\d)", " ", name)
        name = re.sub(r"[+-]?\d+(\.\d+)?\+?", " ", name)
        name = re.sub(r"(?i)\b(vs\.?|v|@|at|against|tonight|today)\b.*$", " ", name)
        name = re.sub(r"[()\[\],:]", " ", name).strip(" -")
        name = re.sub(r"\s+", " ", name).strip()
        return dict(out, sport=sport, market="prop", player=name, stat=key, side=side or "over", line=line)
    # ---- game markets (US leagues)
    sport = sport or detect_sport(raw)
    if sport is None:
        if re.search(r"\b(v|vs)\b", t) or _soccer_team(raw):
            return dict(out, sport="soccer", **_soccer(raw, t, side, nums))
        return dict(out, error="Couldn't tell the sport; say nfl/nba/nhl/mlb/soccer first.")
    if sport == "soccer":
        return dict(out, sport="soccer", **_soccer(raw, t, side, nums))
    found = T.scan(sport, raw)
    if not found:
        return dict(out, sport=sport, error=f"Couldn't find a {sport.upper()} team in '{raw}'.")
    team = found[0][0]
    opp = found[1][0] if len(found) > 1 else None
    if re.search(r"\b(team total|tt)\b", t):
        line = float(nums[-1][0]) if nums else None
        return dict(out, sport=sport, market="team_total", team=team, opp=opp, side=side or "over", line=line)
    if side is not None:
        line = float([n for n, _ in nums][-1]) if nums else None
        return dict(out, sport=sport, market="total", team=team, opp=opp, side=side, line=line)
    if re.search(r"\b(ml|moneyline|money line|to win|win|outright)\b", t):
        return dict(out, sport=sport, market="moneyline", team=team, opp=opp)
    sp = re.search(r"(?<![\w.])([+-]\d+(?:\.\d+)?)", raw)
    if sp:
        return dict(out, sport=sport, market="spread", team=team, opp=opp, line=float(sp.group(1)))
    if re.search(r"\bpk\b|pick ?em", t):
        return dict(out, sport=sport, market="spread", team=team, opp=opp, line=0.0)
    return dict(out, sport=sport, market="moneyline", team=team, opp=opp)


def _prop_name(raw):
    """The player's name from a soccer prop: drop the market words, numbers, yes/no and anything after 'vs'."""
    s = raw
    for phr, _, _ in sorted(SOCCER_PROP, key=lambda x: -len(x[0])):
        s = re.sub(rf"(?i)(?<![a-z]){re.escape(phr)}(?![a-z])", " ", s)
    s = re.sub(r"(?i)\b(epl|soccer|premier league|over|under|o|u|yes|no|not|anytime|to|be|score|scorer|player)\b", " ", s)
    s = re.sub(r"(?i)\b[ou](?=\d)", " ", s)
    s = re.sub(r"[+-]?\d+(\.\d+)?\+?", " ", s)
    s = re.sub(r"(?i)\s(vs\.?|v|@|at|against|tonight|today)\s.*$", " ", " " + s + " ")
    s = re.sub(r"[()\[\],:+]", " ", s)
    return re.sub(r"\s+", " ", s).strip(" -")


def _who(name):
    """'soccer' when the name is a Premier League player (and not an NHL skater with that name), 'nhl' for the reverse,
    'both' when it's both, None when neither. Uses the cached FPL list and NHL rosters (no extra downloads for NHL)."""
    try:
        from .soccer.players import find_players, bootstrap, _norm
        score, fpl = find_players(name, bootstrap())
        fpl = [e for e in fpl if e.get("minutes", 0) >= 90]
    except Exception:
        score, fpl = 0, []
    if not fpl:                                         # La Liga (Highlightly box scores already cached)
        try:
            from .soccer.players_hl import name_index
            ix = name_index()
            k = _norm(name)
            if k in ix["names"] or (len(k.split()) == 1 and len(k) >= 4 and any(t.startswith(k) for t in ix["tokens"])):
                score, fpl = 100, [{"minutes": 90}]
        except Exception:
            pass
    import glob
    import json as _json
    from .common import DATA, norm_name
    key, nhl_full, nhl_last = norm_name(name), False, False
    for f in glob.glob(str(DATA / "nhl" / "roster" / "*.json")):
        try:
            js = _json.load(open(f))
        except Exception:
            continue
        for grp in ("forwards", "defensemen", "goalies"):
            for p in js.get(grp, []):
                first, last = p.get("firstName", {}).get("default", ""), p.get("lastName", {}).get("default", "")
                nhl_full |= key == norm_name(f"{first} {last}")
                nhl_last |= key == norm_name(last)
    nhl = nhl_full or nhl_last
    if fpl and not nhl:
        return "soccer"
    if nhl and not fpl:
        return "nhl"
    if fpl and nhl:
        if score == 100 and not nhl_full:
            return "soccer"
        if nhl_full and score < 100:
            return "nhl"
        return "both"
    return None


def _soccer_team(raw, level=False):
    """True when the text names a team in this week's soccer fixture list (level=True: 3 exact, 2 word, 1 fuzzy, 0 none)."""
    try:
        from .soccer import data as SD
        f = SD.fixtures()
        words = re.sub(r"(?i)\b(to win|win|ml|moneyline|over|under|btts|yes|no|draw|dnb|team|total|o|u)\b|[+-]?\d+(\.\d+)?", " ", raw).strip()
        words = re.sub(r"\s+", " ", words).strip(" -/")
        m, lv = SD.match_team(words, sorted(set(f.home) | set(f.away)), level=True)
        return lv if level else m is not None
    except Exception:
        return 0 if level else False


def _soccer(raw, t, side, nums):
    parts = re.split(r"\s+(?:v|vs\.?|@|-|–|against)\s+", raw, maxsplit=1, flags=re.I)
    d = {}
    if re.search(r"\b(btts|both teams to score)\b", t):
        d.update(market="btts", side="no" if re.search(r"\b(no|n)\b", t) else "yes")
    elif side:
        d.update(market="total", side=side, line=float(nums[-1][0]) if nums else 2.5)
    elif re.search(r"\bdraw no bet|dnb\b", t):
        d.update(market="dnb")
    elif re.search(r"\bdouble chance\b", t):
        d.update(market="double_chance")
    elif re.search(r"\bdraw\b", t):
        d.update(market="draw")
    elif re.search(r"(?<![\w.])([+-]\d+(?:\.\d+)?)", raw):
        d.update(market="handicap", line=float(re.search(r"(?<![\w.])([+-]\d+(?:\.\d+)?)", raw).group(1)))
    else:
        d.update(market="win")
    clean = lambda s: re.sub(r"(?i)\b(to win|win|ml|moneyline|over|under|btts|both teams to score|yes|no|draw no bet|dnb|double chance|draw|o|u)\b|[+-]?\d+(\.\d+)?", " ", s).strip(" -/")
    d["team"] = re.sub(r"\s+", " ", clean(parts[0])).strip()
    d["opp"] = re.sub(r"\s+", " ", clean(parts[1])).strip() if len(parts) > 1 else None
    return d
