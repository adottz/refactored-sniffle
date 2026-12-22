"""Injury news that lands after the lines were pulled: who changed, and what it does to a book number taken before it.

The 4 PM board keeps the books' lines all evening (a new pull costs credits). When a teammate is ruled out at 6 PM the model
sees it on the free re-run, but the saved book price doesn't: comparing the two would call the news itself an edge. So the
books' side is moved too, by the model's own change times how much of the news the books couldn't have known. A book treats a
Questionable player as about a coin flip, so when he's ruled out half the move was already in the price; when a player who
wasn't listed at all is ruled out, none of it was.

    unlisted -> Out        the model's move, in full
    Questionable -> Out    half of it
    Questionable -> plays  half of it, the other way (the model had assumed he'd play, so it doesn't move)

Tested in research/late_news.py. The page flags these lines "late news": the number at the book has probably moved.
"""
from __future__ import annotations

import datetime as dt
import math

from .common import norm_name

PLAYS = {None: 1.0, "Available": 1.0, "Probable": 0.9, "Questionable": 0.5, "Doubtful": 0.15, "Out": 0.0}     # as a book sees it
ROTATION_MIN = 15.0                 # a change to a player under this many minutes a game isn't news for anyone's line
REAL_NEWS = 0.3                     # nor is Probable -> Available or Doubtful -> Out: everyone expected it
lg = lambda p: math.log(min(max(float(p), .02), .98) / (1 - min(max(float(p), .02), .98)))
sg = lambda z: 1 / (1 + math.exp(-z))
is_out = lambda s: s in ("Out", "Doubtful")


def statuses(games):
    """{team: {normalized name: (name, status)}} from a board's games (G League assignments left out)."""
    S = {}
    for g in (games.values() if isinstance(games, dict) else games or []):
        for t, L in (g.get("injuries") or {}).items():
            S.setdefault(t, {})
            for x in L:
                if x.get("player") and not x.get("gl"):
                    S[t][norm_name(x["player"])] = (x["player"], x["status"])
    return S


def at_pull(board, built_et=None):
    """What was known when the lines were pulled: {"time", "report", "status"}. A re-run of a re-run keeps the first one."""
    if board.get("at_pull"):
        return board["at_pull"]
    return dict(time=board.get("lines_built") or built_et, report=(board.get("injury_report") or {}).get("time"),
                status={t: {k: list(v) for k, v in m.items()} for t, m in statuses(board.get("games")).items()})


def changed(pull, now, teams):
    """{team: [dict(n, a, b, min)]}: rotation players whose status changed since the pull, biggest minutes first."""
    out = {}
    for t in set(pull["status"]) | set(now):
        a, b = pull["status"].get(t) or {}, now.get(t) or {}
        rot = {norm_name(x["name"]): x.get("min") or 0 for x in (teams.get(t) or {}).get("rotation", [])}
        for k in set(a) | set(b):
            x, y = (a.get(k) or [None, None]), (b.get(k) or [None, None])
            if abs(PLAYS.get(x[1], 1) - PLAYS.get(y[1], 1)) < REAL_NEWS or rot.get(k, 0) < ROTATION_MIN:
                continue
            out.setdefault(t, []).append(dict(n=y[0] or x[0], a=x[1], b=y[1], min=round(rot[k], 1)))
        if t in out:
            out[t].sort(key=lambda z: -z["min"])
    return out


def books_move(m0, m1, mates, q=None):
    """How far (log-odds) the books' price from the pull should move for `mates` changing status since. m0 and m1 are the
    model's untouched chances then and now; q {normalized name: move if he sits} from the pull's both-ways runs."""
    if not mates:
        return 0.0
    left = sum(x["min"] * (is_out(x["b"]) - is_out(x["a"])) for x in mates)                       # minutes the model saw leave
    seen = sum(x["min"] * (PLAYS.get(x["a"], 1) - PLAYS.get(x["b"], 1)) for x in mates if is_out(x["b"]) != is_out(x["a"]))
    mv = 0.0
    if left:
        mv += max(0.0, min(1.0, seen / left)) * (lg(m1) - lg(m0))
    for x in mates:                                                                               # changes the model doesn't see
        if is_out(x["b"]) == is_out(x["a"]) and (q or {}).get(norm_name(x["n"])) is not None:
            mv += (PLAYS.get(x["a"], 1) - PLAYS.get(x["b"], 1)) * q[norm_name(x["n"])]
    return mv


def started(row, now=None):
    try:
        return dt.datetime.fromisoformat(str(row["start"]).replace("Z", "+00:00")) <= (now or dt.datetime.now(dt.timezone.utc))
    except (KeyError, ValueError):
        return False


def words(x):
    """'Tyrese Maxey ruled out (was Questionable)'."""
    b = {"Out": "ruled out", "Doubtful": "now Doubtful", "Questionable": "now Questionable", "Probable": "now Probable", "Available": "cleared to play", None: "cleared to play"}[x["b"]]
    return f"{x['n']} {b}" + (f" (was {x['a']})" if x["a"] else "")
