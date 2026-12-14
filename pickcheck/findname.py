"""Match a garbled or voice-typed player name to this season's real players (NBA, NFL).

    python -m pickcheck.findname "thai drones"            # closest names, both sports
    python -m pickcheck.findname "thai drones" --sport nba
    python -m pickcheck.findname --team MEM --sport nba   # the team's current players (last 30 days)

Names come from this season's box scores, not from memory, so traded players show their current team.
It only lists candidates; Claude picks the one that fits (sound-alike, team, position) and says which it picked.
"""
from __future__ import annotations

import argparse
import signal
import difflib
import re
import unicodedata

import pandas as pd


def _nba():
    from .nba import data as D
    d = D.player_box([D.season_label()])
    d = d[d.played]
    g = d.groupby("pid").agg(name=("athlete_display_name", "last"), team=("team", "last"), pos=("pos", "last"),
                             last=("date", "max"), gp=("date", "size"))
    g["sport"] = "nba"
    return g.reset_index(drop=True)


def _nfl():
    from .nfl import data as ND
    from .nfl import yards as Y
    from .nfl.props import DATA
    S = ND.current_season()
    Y.fetch(f"{DATA}/stats_player_week_{S}.parquet", f"{Y.BASE}/stats_player/stats_player_week_{S}.parquet")
    w = pd.read_parquet(f"{DATA}/stats_player_week_{S}.parquet",
                        columns=["player_id", "player_display_name", "position", "week", "season_type", "team"])
    w = w.sort_values(["season_type", "week"])
    g = w.groupby("player_id").agg(name=("player_display_name", "last"), team=("team", "last"), pos=("position", "last"),
                                   last=("week", "last"), gp=("week", "size"))
    g["sport"] = "nfl"
    return g.reset_index(drop=True)


SUFFIXES = {"jr", "sr", "ii", "iii", "iv", "v"}


def _clean(s):
    """Lowercase ASCII words, spaces kept (the shared norm() joins words, which hides first vs last name)."""
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return [t for t in re.sub(r"[^a-z]+", " ", s).split() if t not in SUFFIXES]


def _skeleton(w):
    """Rough sound key for one word: fold look-alike consonants (voice typing swaps these), drop vowels and h/w/y.
    c g j k q -> k, s z -> s, v f -> f, b p -> p, d t -> t."""
    w = w.translate(str.maketrans("cgjkqszvfbpdt", "kkkkkssffpptt"))
    return re.sub(r"(.)\1+", r"\1", w[:1] + re.sub(r"[aeiouhwy]", "", w[1:]))


def _tok(a, b):
    spell = difflib.SequenceMatcher(None, a, b).ratio()
    sa, sb = _skeleton(a), _skeleton(b)
    sound = 0.8 * difflib.SequenceMatcher(None, sa, sb).ratio() if len(sa) >= 3 and len(sb) >= 3 else 0.0
    return max(spell, sound)


def score(q, name):
    """Best of: whole-name spelling, and word by word (each typed word to its closest word in the name)."""
    qt, nt = _clean(q), _clean(name)
    if not qt or not nt:
        return 0.0
    full = difflib.SequenceMatcher(None, " ".join(qt), " ".join(nt)).ratio()
    words = sum(max(_tok(a, b) for b in nt) for a in qt) / len(qt)
    return max(full, words)


def same_person(q, name):
    """Strict check used before trusting a match (grading, prices, links, splits): the last names must agree
    (spelling 0.85+) and the first names must start alike and be close (0.8+) or one a short form of the other
    (Steph/Stephen, Nic/Nicolas, Ja/Jay). Stops a shared first or last name from passing: Aaron Rodgers is not
    Aaron Jones, LeBron James is not Bronny James, Mikal Bridges is not Miles Bridges, Nikola Jokic is not Nikola Jovic.
    Voice-garbled names go through `python -m pickcheck.findname` first, not this check."""
    qt, nt = _clean(q), _clean(name)
    if not qt or not nt:
        return False
    if difflib.SequenceMatcher(None, qt[-1], nt[-1]).ratio() < 0.85:
        return False
    if len(qt) == 1 or len(nt) == 1:          # one name only: the last-name check above is all there is
        return True
    qf, nf = "".join(qt[:-1]), "".join(nt[:-1])
    if qf[0] != nf[0]:
        return False
    return (qf.startswith(nf) or nf.startswith(qf) or difflib.SequenceMatcher(None, qf, nf).ratio() >= 0.8)


def best_match(q, names):
    """Index of the best-scoring name that also passes same_person, or None (names: a pandas Series or list)."""
    best, best_s = None, -1.0
    items = names.items() if hasattr(names, "items") else enumerate(names)
    for i, n in items:
        if not isinstance(n, str) or not n:
            continue
        s = score(q, n)
        if s > best_s and same_person(q, n):
            best, best_s = i, s
    return best


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("name", nargs="?", default="")
    ap.add_argument("--sport", choices=["nba", "nfl"])
    ap.add_argument("--team", help="team abbreviation, e.g. MEM, KC: list that team's current players")
    ap.add_argument("-n", type=int, default=8)
    a = ap.parse_args(argv)
    if hasattr(signal, "SIGPIPE"):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)   # quiet when piped into head
    frames, errs = [], []
    for sp, fn in (("nba", _nba), ("nfl", _nfl)):
        if a.sport in (None, sp):
            try:
                frames.append(fn())
            except Exception as e:  # say what failed, keep the other sport
                errs.append(f"{sp}: data load failed ({type(e).__name__}: {e})")
    for e in errs:
        print(e)
    if not frames:
        return 1
    P = pd.concat(frames, ignore_index=True)
    if a.team:
        T = P[P.team.str.upper() == a.team.upper()]
        if T.sport.eq("nba").any():   # NBA: only players seen in the team's last 30 days
            cut = T[T.sport == "nba"]["last"].max() - pd.Timedelta(days=30)
            T = T[(T.sport != "nba") | (T["last"] >= cut)]
        if a.name:
            T = T.assign(s=T.name.map(lambda n: score(a.name, n))).sort_values(["s", "gp"], ascending=False)
        else:
            T = T.sort_values("gp", ascending=False)
        P = T
    else:
        if not a.name:
            ap.error("give a name or --team")
        P = P.assign(s=P.name.map(lambda n: score(a.name, n))).sort_values(["s", "gp"], ascending=False).head(a.n)
    for r in P.itertuples():
        s = f"  match {r.s:.2f}" if "s" in P.columns else ""
        last = r.last.date() if hasattr(r.last, "date") else f"week {r.last}"
        print(f"{r.sport.upper()}  {r.name:<26} {r.team:<4} {r.pos:<3} games {r.gp:<3} last {last}{s}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
