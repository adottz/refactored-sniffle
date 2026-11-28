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
    # NFL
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
    ("shots on goal", "nhl", "sog"), ("sog", "nhl", "sog"), ("saves", "nhl", "saves"),
    ("anytime goal", "nhl", "goal"), ("goals", "nhl", "goal"), ("goal", "nhl", "goal"),
    # MLB
    ("total bases", "mlb", "tb"), ("strikeouts", "mlb", "k"), ("ks", "mlb", "k"), ("hits", "mlb", "hits"), ("hit", "mlb", "hits"),
    ("home run", "mlb", "hr"), ("hr", "mlb", "hr"),
    # soccer (player)
    ("shots on target", "soccer", "sot"), ("anytime goalscorer", "soccer", "goal"),
]
SOCCER_STAT = [("shots on target", "sot"), ("sot", "sot"), ("corners", "corners"), ("corner", "corners"), ("cards", "cards"), ("card", "cards"),
               ("bookings", "cards"), ("booking", "cards"), ("shots", "shots")]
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
    nums = re.findall(r"(?<![\w.])([+-]?\d+(?:\.\d+)?)(\+)?", raw)
    sst = next((key for phr, key in SOCCER_STAT if re.search(rf"(?<![a-z]){phr}(?![a-z])", t)), None)
    if sst and sport in (None, "soccer"):
        rest = re.sub(rf"(?i)\b({'|'.join(p for p, _ in SOCCER_STAT)})\b", " ", raw)
        two = re.search(r"\b(v|vs)\b", t)
        if two or _soccer_team(rest):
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
    # ---- player-prop stat keyword?
    stat = None
    for phrase, sp, key in STATS:
        if re.search(rf"(?<![a-z]){re.escape(phrase)}(?![a-z])", t.replace("+", " ").replace("/", " ")):
            stat = (sp, key, phrase)
            break
    side = None
    if re.search(r"\b(over|o)\s*\d", t) or re.search(r"\bover\b", t):
        side = "over"
    if re.search(r"\b(under|u)\s*\d", t) or re.search(r"\bunder\b", t):
        side = "under"
    nums = re.findall(r"(?<![\w.])([+-]?\d+(?:\.\d+)?)(\+)?", raw)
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
        name = re.sub(rf"(?i)\b({re.escape(phrase)}|over|under|o|u|anytime|to score)\b", " ", raw)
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


def _soccer_team(raw):
    """True when the text names a team in this week's soccer fixture list."""
    try:
        from .soccer import data as SD
        f = SD.fixtures()
        words = re.sub(r"(?i)\b(to win|win|ml|moneyline|over|under|btts|yes|no|draw|dnb)\b|[+-]?\d+(\.\d+)?", " ", raw).strip()
        return SD.match_team(words, sorted(set(f.home) | set(f.away))) is not None
    except Exception:
        return False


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
