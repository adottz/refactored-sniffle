"""Late injury news and a book number taken hours earlier (Dec 22, 2026): what should the real chance be?

The pre-tip re-run knows who was ruled out after the lines were pulled; the saved book number doesn't. For every graded NBA
line (logs/scans) this compares the official injury report at the time of the pull with the last one before the first tips
(6:30 PM ET), keeps the lines of players with a rotation teammate (15+ minutes) whose status changed, runs the model with
both lists, and scores the ways to combine them. Free: past reports and box scores only.

    python research/late_news.py            # ~2.5 minutes
    python research/late_news.py --score    # just the scores, from the saved run

Result (Dec 14-20, 2026): on 120 lines where a rotation teammate was newly out, the over hit 61.7% and the books' number from before
the news said 49.7%. Moving that number too (pickcheck.latenews) took the real chance's Brier from .2526 to .2428.
"""
import datetime as dt
import json
import pickle
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from pickcheck import grade as GR, lean as LN                       # noqa: E402
from pickcheck.common import ET, OVERRIDES, _session, norm_name     # noqa: E402
from pickcheck.nba import data as D, props as PR                    # noqa: E402
from pickcheck.nba.check import _full_names                         # noqa: E402
from pickcheck.pro import _first_last                               # noqa: E402

URL = "https://ak-static.cms.nba.com/referee/injury/Injury-Report_{}_{}.pdf"
CACHE = ROOT / "data" / "nba" / "late_news_reports.pkl"
PLAY = {None: 1.0, "Available": 1.0, "Probable": .9, "Questionable": .5, "Doubtful": .15, "Out": 0.0}     # how likely he was to play, as a book sees it


def report(day, at, back=8):
    """Rows for `day`'s games from the newest report at or before `at` (one request a second, as the site asks)."""
    C = pickle.loads(CACHE.read_bytes()) if CACHE.exists() else {}
    key = (day, at.strftime("%Y-%m-%d %H:%M"))
    if key not in C:
        t = at.replace(minute=at.minute // 15 * 15)
        for _ in range(back):
            r = _session.get(URL.format(t.strftime("%Y-%m-%d"), t.strftime("%I_%M%p")), timeout=30)
            time.sleep(1.1)
            if r.status_code == 200 and r.content[:4] == b"%PDF":
                C[key] = D.parse_injury_report(r.content)
                CACHE.write_bytes(pickle.dumps(C))
                break
            t -= dt.timedelta(minutes=15)
    names, mdy = {D.norm(f): a for a, f in _full_names().items()}, pd.Timestamp(day).strftime("%m/%d/%Y")
    return {(names.get(D.norm(r["team"]), r["team"]), norm_name(_first_last(r["player"]))): r["status"] for r in C.get(key, [])
            if r.get("game_date") == mdy and r.get("player") and not str(r.get("reason") or "").startswith("G League")}


def night(job):
    """One night: every graded line whose team had a status change, the model with both lists."""
    day, g, a, z, mins, at = job
    ch = {}
    for k in set(a) | set(z):
        if a.get(k) != z.get(k) and mins.get(k[1], 0) >= 15:
            ch.setdefault(k[0], []).append((k[1], a.get(k), z.get(k), mins[k[1]]))
    msg = f"{day}: lines pulled {at:%a %-I:%M %p}, {len(g)} graded; changes by 6:30 PM: " + (", ".join(f"{t} {n} {x or 'not listed'}->{y or 'cleared'}" for t, L in ch.items() for n, x, y, _ in L) or "none")
    E, out, is_out = PR._memo(("engine", day), lambda: PR.Engine(day)), [], lambda s: s in ("Out", "Doubtful")
    for r in g.itertuples():
        pid = E.find_player(r.player)
        t = E.last.loc[pid].team if pid is not None else None
        mine = [c for c in ch.get(t, []) if c[0] != norm_name(r.player)]
        if not mine:
            continue
        P = {}
        for tag, S in (("a", a), ("z", z)):
            OVERRIDES["out"] = {n for (tm, n), s in S.items() if is_out(s) and n != norm_name(r.player)}
            try:
                with LN.off():
                    P[tag] = PR.check_prop(r.player, r.stat, "over", r.line, date=day, nsim=20000).p_decided
            except (Exception, SystemExit) as e:
                P["err"] = str(e)[:80]
        OVERRIDES["out"] = set()
        if "a" not in P or "z" not in P:
            continue
        wm = sum(m * (is_out(y) - is_out(x)) for _, x, y, m in mine)                       # minutes the model sees leave
        wk = sum(m * (PLAY.get(x, 1) - PLAY.get(y, 1)) for _, x, y, m in mine)             # minutes a book sees leave
        out.append(dict(date=day, team=t, player=r.player, stat=r.stat, line=r.line, y=r.y, market=r.market, model=r.model, before=P["a"], after=P["z"], wm=wm, wk=wk,
                        what="; ".join(f"{n} {x or '-'}>{y or '-'}" for n, x, y, _ in mine)))
    return msg, out


def main():
    from concurrent.futures import ProcessPoolExecutor
    t0 = time.time()
    G = GR.grade_scans()
    G = G[G.sport == "nba"].reset_index(drop=True)
    pulls = {}
    for f in sorted((ROOT / "logs" / "scans").glob("nba_*.json")):
        s = json.loads(f.read_text())
        for r in s["rows"]:
            pulls.setdefault((str(GR._et_date(r.get("start") or s["at"])), r["player"], r["stat"], r["line"]), s["at"])
    box, jobs = D.player_box([D.season_label()]), []
    for day, g in G.groupby("date"):
        at = pd.Timestamp(pulls[(day,) + tuple(g.iloc[0][["player", "stat", "line"]])]).tz_convert(ET).to_pydatetime()
        past = box[(box.date < day) & (box.date >= pd.Timestamp(day) - pd.Timedelta(days=21)) & (box["min"] > 0)]
        mins = {norm_name(k): v for k, v in past.groupby("athlete_display_name")["min"].mean().items()}
        jobs.append((day, g, report(day, at), report(day, dt.datetime.combine(pd.Timestamp(day).date(), dt.time(18, 30), ET)), mins, at))
    out = []
    with ProcessPoolExecutor(min(4, len(jobs))) as ex:
        for msg, o in ex.map(night, jobs):
            print(msg, flush=True)
            out += o
    X = pd.DataFrame(out)
    X.to_parquet(ROOT / "data" / "nba" / "late_news.parquet")
    print(f"{len(X)} graded lines with a teammate's status changed ({time.time() - t0:.0f}s)")
    score(X)


def score(X):
    """Brier of the real chance on those lines: the stale book number, the shipped rule (pickcheck.latenews), the full move."""
    lg = lambda p: np.log(np.clip(p, .02, .98) / (1 - np.clip(p, .02, .98)))
    sg = lambda z: 1 / (1 + np.exp(-z))
    real = lambda m, k: sg(.25 * lg(m) + .75 * lg(k))
    B = lambda p, y: round(float(((p - y) ** 2).mean()), 4)
    d = lg(X.after) - lg(X.before)
    f = np.nan_to_num(np.where(X.wm != 0, np.clip(X.wk / X.wm.replace(0, np.nan), 0, 1), 0))
    R = {}
    for name, k in (("every line on those teams", X.y >= 0), ("a rotation teammate newly out (the model moved)", d >= .1), ("the biggest moves", d >= .25)):
        x, mk = X[k], X.market[k]
        R[name] = dict(n=int(len(x)), over_hit=round(float(x.y.mean()), 3), books_said=round(float(mk.mean()), 3),
                       brier=dict(before_news=B(real(x.before, mk), x.y), model_only=B(real(x.after, mk), x.y), rule=B(real(x.after, sg(lg(mk) + f[k] * d[k])), x.y),
                                  full=B(real(x.after, sg(lg(mk) + d[k])), x.y)))
        print(name, json.dumps(R[name]))
    (ROOT / "research" / "late_news.json").write_text(json.dumps(dict(first=str(X.date.min()), last=str(X.date.max()), results=R), indent=1))


if __name__ == "__main__":
    score(pd.read_parquet(ROOT / "data" / "nba" / "late_news.parquet")) if "--score" in sys.argv else main()
