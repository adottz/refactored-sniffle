"""Team names -> league abbreviations. Matching is case-insensitive on any alias."""
from __future__ import annotations

import re

NFL = {
    "ARI": "arizona cardinals cards", "ATL": "atlanta falcons", "BAL": "baltimore ravens", "BUF": "buffalo bills",
    "CAR": "carolina panthers", "CHI": "chicago bears", "CIN": "cincinnati bengals", "CLE": "cleveland browns",
    "DAL": "dallas cowboys", "DEN": "denver broncos", "DET": "detroit lions", "GB": "green bay packers gb",
    "HOU": "houston texans", "IND": "indianapolis colts", "JAX": "jacksonville jaguars jags", "KC": "kansas city chiefs kc",
    "LV": "las vegas raiders oakland lv", "LAC": "los angeles chargers la chargers lac", "LA": "los angeles rams la rams lar",
    "MIA": "miami dolphins", "MIN": "minnesota vikings", "NE": "new england patriots pats ne", "NO": "new orleans saints",
    "NYG": "new york giants ny giants nyg", "NYJ": "new york jets ny jets nyj", "PHI": "philadelphia eagles",
    "PIT": "pittsburgh steelers", "SF": "san francisco 49ers niners sf", "SEA": "seattle seahawks", "TB": "tampa bay buccaneers bucs tb",
    "TEN": "tennessee titans", "WAS": "washington commanders",
}
NBA = {
    "ATL": "atlanta hawks", "BOS": "boston celtics", "BKN": "brooklyn nets bkn bk", "CHA": "charlotte hornets",
    "CHI": "chicago bulls", "CLE": "cleveland cavaliers cavs", "DAL": "dallas mavericks mavs", "DEN": "denver nuggets",
    "DET": "detroit pistons", "GS": "golden state warriors gsw dubs", "HOU": "houston rockets", "IND": "indiana pacers",
    "LAC": "la clippers los angeles clippers lac", "LAL": "los angeles lakers la lakers lal", "MEM": "memphis grizzlies grizz",
    "MIA": "miami heat", "MIL": "milwaukee bucks", "MIN": "minnesota timberwolves wolves", "NO": "new orleans pelicans pels nop",
    "NY": "new york knicks nyk", "OKC": "oklahoma city thunder", "ORL": "orlando magic", "PHI": "philadelphia 76ers sixers",
    "PHX": "phoenix suns", "POR": "portland trail blazers blazers", "SAC": "sacramento kings", "SA": "san antonio spurs sas",
    "TOR": "toronto raptors", "UTAH": "utah jazz uta", "WSH": "washington wizards was wiz",
}
NHL = {
    "ANA": "anaheim ducks", "BOS": "boston bruins", "BUF": "buffalo sabres", "CGY": "calgary flames", "CAR": "carolina hurricanes canes",
    "CHI": "chicago blackhawks hawks", "COL": "colorado avalanche avs", "CBJ": "columbus blue jackets", "DAL": "dallas stars",
    "DET": "detroit red wings wings", "EDM": "edmonton oilers", "FLA": "florida panthers", "LAK": "los angeles kings la kings",
    "MIN": "minnesota wild", "MTL": "montreal canadiens habs", "NSH": "nashville predators preds", "NJD": "new jersey devils",
    "NYI": "new york islanders isles", "NYR": "new york rangers", "OTT": "ottawa senators sens", "PHI": "philadelphia flyers",
    "PIT": "pittsburgh penguins pens", "SJS": "san jose sharks", "SEA": "seattle kraken", "STL": "st louis blues st. louis blues",
    "TBL": "tampa bay lightning bolts", "TOR": "toronto maple leafs leafs", "UTA": "utah mammoth utah hockey club",
    "VAN": "vancouver canucks", "VGK": "vegas golden knights knights", "WSH": "washington capitals caps", "WPG": "winnipeg jets",
}
MLB = {
    "AZ": "arizona diamondbacks dbacks ari", "ATL": "atlanta braves", "BAL": "baltimore orioles os", "BOS": "boston red sox",
    "CHC": "chicago cubs", "CWS": "chicago white sox chw", "CIN": "cincinnati reds", "CLE": "cleveland guardians",
    "COL": "colorado rockies", "DET": "detroit tigers", "HOU": "houston astros", "KC": "kansas city royals",
    "LAA": "los angeles angels anaheim angels", "LAD": "los angeles dodgers la dodgers", "MIA": "miami marlins",
    "MIL": "milwaukee brewers", "MIN": "minnesota twins", "NYM": "new york mets", "NYY": "new york yankees",
    "ATH": "athletics oakland as a's sacramento", "PHI": "philadelphia phillies phils", "PIT": "pittsburgh pirates bucs",
    "SD": "san diego padres", "SF": "san francisco giants", "SEA": "seattle mariners", "STL": "st louis cardinals st. louis cardinals",
    "TB": "tampa bay rays", "TEX": "texas rangers", "TOR": "toronto blue jays jays", "WSH": "washington nationals nats",
}
LEAGUES = {"nfl": NFL, "nba": NBA, "nhl": NHL, "mlb": MLB}
_NICK = {"nfl": set("cardinals falcons ravens bills panthers bears bengals browns cowboys broncos lions packers texans colts jaguars chiefs raiders "
                    "chargers rams dolphins vikings patriots saints giants jets eagles steelers 49ers seahawks buccaneers titans commanders".split())}
# words that are a team's nickname alone and unambiguous inside one league
_STOP = {"new", "york", "los", "angeles", "la", "san", "st", "st.", "city", "bay", "las", "of"}


def full(league: str, ab: str):
    """'KC' -> 'Kansas City Chiefs' (the city and nickname that lead the alias list)."""
    words = LEAGUES[league].get(ab, ab).split()
    n = next((i + 1 for i, w in enumerate(words) if w in _NICK.get(league, ())), 2)
    return " ".join(w if w[0].isdigit() else w.capitalize() for w in words[:n])


def _norm(s):
    return re.sub(r"[^a-z0-9 ]", " ", s.lower()).split()


def find(league: str, text: str):
    """Abbreviation for a team name / city / nickname / abbreviation, or None."""
    table = LEAGUES[league]
    t = text.strip()
    if t.upper() in table:
        return t.upper()
    words = " ".join(_norm(t))
    best, score = None, 0
    for ab, names in table.items():
        full = " ".join(_norm(names))
        if words and f" {words} " in f" {full} ":
            s = len(words)
            if s > score:
                best, score = ab, s
    return best


def scan(league: str, text: str):
    """All teams mentioned in free text, in order of appearance: [(abbr, start_index)]."""
    table = LEAGUES[league]
    low = " " + " ".join(_norm(text)) + " "
    hits = {}
    for ab, names in table.items():
        toks = _norm(names)
        cands = set(toks) - _STOP
        # multi-word phrases first (e.g. "golden state", "trail blazers")
        phrases = [" ".join(toks[i:i + 2]) for i in range(len(toks) - 1)]
        for c in list(phrases) + sorted(cands, key=len, reverse=True):
            if len(c) < 2:
                continue
            i = low.find(f" {c} ")
            if i >= 0:
                hits[ab] = min(hits.get(ab, 10 ** 6), i)
        raw = text.split()                 # abbreviations count only when typed in capitals ("NO", not "no")
        for k, w in enumerate(raw):
            if re.sub(r"[^A-Za-z]", "", w) == ab:
                hits[ab] = min(hits.get(ab, 10 ** 6), sum(len(x) + 1 for x in raw[:k]))
    return sorted(hits.items(), key=lambda kv: kv[1])
