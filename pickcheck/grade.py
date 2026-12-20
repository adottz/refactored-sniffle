"""Grade picks and scanned lines from the box scores (NBA: sportsdataverse box scores; NFL: nflverse weekly stats).

    python -m pickcheck.grade --sport nba --player "Ty Jerome" --stat pts --line 21.5 --side over --date 2026-12-01
    python -m pickcheck.grade --scans          # grade every saved slate scan (logs/scans/) and print the REAL-LINE record:
                                               # model vs market vs blend at the books' own lines (Brier, calibration)
    python -m pickcheck.grade --picks          # grade every pick logged by --live / the parlay (logs/picks.jsonl)

The scans are the free real-line test the NBA model never had: every line there is a real book line with its no-vig
price, recorded before the game. Players who didn't play are voided, not counted. Box-score files refresh a few times a
day, so last night's games usually grade the next morning.
"""
from __future__ import annotations

import argparse
import glob
import json
from datetime import datetime, timedelta, timezone

import numpy as np
import pandas as pd

from .common import ROOT
from .findname import best_match

COMBOS = {"pra": ("pts", "reb", "ast"), "pr": ("pts", "reb"), "pa": ("pts", "ast"), "ra": ("reb", "ast")}
NFL_COL = {"pass_yds": "passing_yards", "pass_att": "attempts", "completions": "completions", "rush_yds": "rushing_yards",
           "rush_att": "carries", "rec_yds": "receiving_yards", "rec": "receptions"}
_CACHE = {}


def _et_date(iso_utc):
    t = datetime.fromisoformat(iso_utc.replace("Z", "+00:00"))
    return (t - timedelta(hours=5)).date()          # ET (close enough for game dates: games start after 7 AM ET)


def _nba_box():
    if "nba" not in _CACHE:
        from .nba import data as D
        y = D.season_label()
        _CACHE["nba"] = D.player_box([y - 1, y])
    return _CACHE["nba"]


def _nfl_week():
    if "nfl" not in _CACHE:
        from .nfl import data as ND
        from .nfl import yards as Y
        from .nfl.props import DATA
        S = ND.current_season()
        f = f"{DATA}/stats_player_week_{S}.parquet"
        Y.fetch(f, f"{Y.BASE}/stats_player/stats_player_week_{S}.parquet")
        w = pd.read_parquet(f)
        g = ND.games(max_age_h=6.0)
        _CACHE["nfl"] = (w, g)
    return _CACHE["nfl"]


def actual(sport, player, stat, date, teams=None):
    """(value, note). value None = no game / didn't play / not in the data yet."""
    date = pd.Timestamp(date)
    if sport == "nba":
        d = _nba_box()
        x = d[d.date == date]
        if teams:
            x = x[x.team.isin(teams) | x.opp.isin(teams)]
        if x.empty:
            return None, f"no NBA box scores for {date:%b %d} yet"
        i = best_match(player, x.athlete_display_name)
        if i is None:
            return None, f"{player} not in the {date:%b %d} box scores (didn't play or name mismatch)"
        r = x.loc[i]
        if not r.played:
            return None, f"{r.athlete_display_name} didn't play ({date:%b %d})"
        if stat in COMBOS:
            return float(sum(r[s] for s in COMBOS[stat])), f"{r.athlete_display_name} {r.team} vs {r.opp}, {r['min']:.0f} min"
        return float(r[stat]), f"{r.athlete_display_name} {r.team} vs {r.opp}, {r['min']:.0f} min"
    if sport == "nfl":
        w, g = _nfl_week()
        gm = g[g.gameday == f"{date:%Y-%m-%d}"]
        if teams:
            gm = gm[gm.home_team.isin(teams) | gm.away_team.isin(teams)]
        if gm.empty:
            return None, f"no NFL game on {date:%b %d} for those teams"
        x = w[w.game_id.isin(gm.game_id)]
        if x.empty:
            return None, "weekly stats for that game aren't published yet"
        i = best_match(player, x.player_display_name)
        if i is None:
            return None, f"{player} has no stat line in that game (inactive, or no touches)"
        r = x.loc[i]
        if stat == "atd":
            return float((r.rushing_tds or 0) + (r.receiving_tds or 0) > 0), f"{r.player_display_name} {r.team}"
        return float(r[NFL_COL[stat]] or 0), f"{r.player_display_name} {r.team} vs {r.opponent_team}"
    return None, f"grading not wired for {sport}"


def outcome(value, side, line):
    if value is None:
        return "void"
    if value == line:
        return "push"
    over = value > line
    return "won" if (over if side in ("over", "yes") else not over) else "lost"


def _teams_from_game(sport, game):
    from . import teams as T
    parts = [s.strip() for s in game.split(" @ ")]
    out = [T.find(sport, s) for s in parts] if sport in T.LEAGUES else []
    return [t for t in out if t] or None


def _finished(start_iso=None, et_date=None):
    """A game counts as finished 4 hours after its start (or, with no start time, the day after its ET date)."""
    now = datetime.now(timezone.utc)
    if start_iso:
        return now >= datetime.fromisoformat(start_iso.replace("Z", "+00:00")) + timedelta(hours=4)
    return (now - timedelta(hours=5)).date() > et_date


def grade_scans():
    rows, seen = [], set()
    for f in sorted(glob.glob(str(ROOT / "logs" / "scans" / "*.json"))):      # oldest first: the earliest scan of a line counts
        s = json.load(open(f))
        for r in s["rows"]:
            date = _et_date(r["start"]) if r.get("start") else _et_date(s["at"])
            if not _finished(r.get("start"), date):
                continue                      # not played yet (or still going)
            key = (s["sport"], str(date), r["player"], r["stat"], r["line"])
            if key in seen:                   # the same line scanned twice counts once
                continue
            seen.add(key)
            v, note = actual(s["sport"], r["player"], r["stat"], date, _teams_from_game(s["sport"], r["game"]))
            if v is None or v == r["line"]:
                continue
            rows.append(dict(sport=s["sport"], date=str(date), player=r["player"], stat=r["stat"], line=r["line"],
                             y=float(v > r["line"]), model=r["model"], market=r["market"], blend=r["blend"], actual=v))
    return pd.DataFrame(rows)


def _brier(p, y):
    return float(np.mean((np.asarray(p) - np.asarray(y)) ** 2))


def _ll(p, y):
    p = np.clip(np.asarray(p, float), 1e-4, 1 - 1e-4)
    y = np.asarray(y, float)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def record_text(G):
    if G.empty:
        return ("No scanned lines can be graded yet (games not played, or box scores not published). "
                "Run python -m pickcheck.scan before games, then this the next morning.")
    L = [f"REAL-LINE RECORD  {len(G)} graded book lines ({G.date.min()} to {G.date.max()}; {', '.join(sorted(G.sport.unique()))})",
         f"  overs hit {G.y.mean():.1%}; the market said {G.market.mean():.1%}, the model {G.model.mean():.1%}",
         "               Brier    log loss   (lower is better; a coin flip scores 0.250 / 0.693)"]
    for k in ("model", "market", "blend"):
        L.append(f"  {k:<10}   {_brier(G[k], G.y):.4f}   {_ll(G[k], G.y):.4f}")
    L.append("  Calibration (model's over chance -> how often the over hit):")
    for lo, hi in ((0, .35), (.35, .45), (.45, .55), (.55, .65), (.65, 1.01)):
        x = G[(G.model >= lo) & (G.model < hi)]
        if len(x):
            L.append(f"    {lo:.0%}-{min(hi, 1):.0%}: {len(x):4d} lines, overs hit {x.y.mean():.1%} (model said {x.model.mean():.1%}, market {x.market.mean():.1%})")
    gap = G[(G.model - G.market).abs() >= 0.10]
    if len(gap):
        model_side = np.where(gap.model > gap.market, gap.y, 1 - gap.y)
        L.append(f"  When model and market were 10+ points apart ({len(gap)} lines): the model's side won {model_side.mean():.1%}")
    for col, title in (("sport", "By sport"), ("stat", "By stat")):
        parts = [(k, x) for k, x in G.groupby(col) if len(x) >= 5]
        if len(parts) > 1 or (col == "stat" and parts):
            L.append(f"  {title} (Brier: model / market / blend; 10+ apart: model's side)")
            for k, x in sorted(parts, key=lambda kx: -len(kx[1])):
                gp = x[(x.model - x.market).abs() >= 0.10]
                ms = np.where(gp.model > gp.market, gp.y, 1 - gp.y)
                gs = f"; 10+ apart {int(ms.sum())}/{len(gp)}" if len(gp) else ""
                L.append(f"    {k:<8} {len(x):4d} lines, overs {x.y.mean():.0%}: {_brier(x.model, x.y):.3f} / {_brier(x.market, x.y):.3f} / "
                         f"{_brier(x.blend, x.y):.3f}{gs}")
    if len(G) < 300:
        L.append(f"  Small sample: {len(G)} lines. Differences under ~0.005 Brier are noise until there are several hundred.")
    return "\n".join(L)


def fit_real_lines(G, min_n=100):
    """The real-line calibration the apps show next to the model (owner, Dec 20, 2026: "improve on yourself").

    Per sport, on every graded book line: P(over) = sigmoid(a*logit(market) + b*logit(model) + c), lightly
    regularised, checked by leaving one day out against the market alone and the model alone. Saved to
    calibration/real_lines.json with the evidence; the app builders turn each posted line into a 'calibrated'
    chance with it. Refit after every grading run, so it improves as the record grows."""
    from scipy.optimize import minimize
    from .common import save_cal
    lg = lambda p: np.log(np.clip(p, 1e-4, 1 - 1e-4) / (1 - np.clip(p, 1e-4, 1 - 1e-4)))
    sg = lambda z: 1 / (1 + np.exp(-z))

    def fit(x):
        X = np.column_stack([lg(x.market.values), lg(x.model.values), np.ones(len(x))])
        y = x.y.values

        def nll(w):
            z = X @ w
            return np.mean(np.logaddexp(0, z) - y * z) + 0.002 * np.sum(w[:2] ** 2)
        return minimize(nll, np.array([1.0, 0.0, 0.0]), method="L-BFGS-B").x
    out = {}
    for sp, x in G.groupby("sport"):
        x = x.dropna(subset=["market", "model"])
        if len(x) < min_n:
            out[sp] = dict(n=int(len(x)), use=False, note=f"only {len(x)} graded lines (needs {min_n})")
            continue
        pr = []
        for d in sorted(x.date.unique()):
            tr, te = x[x.date != d], x[x.date == d]
            if len(tr) < 50:
                continue
            w = fit(tr)
            pr.append(pd.DataFrame(dict(p=sg(np.column_stack([lg(te.market.values), lg(te.model.values), np.ones(len(te))]) @ w), y=te.y.values,
                                        m=te.model.values, k=te.market.values)))
        P = pd.concat(pr) if pr else None
        w = fit(x)
        b = lambda p, y: float(np.mean((p - y) ** 2))
        out[sp] = dict(n=int(len(x)), first=str(x.date.min()), last=str(x.date.max()), w=[round(float(v), 4) for v in w],
                       brier_fit_lodo=round(b(P.p, P.y), 4) if P is not None else None, brier_market=round(b(P.k, P.y), 4) if P is not None else None,
                       brier_model=round(b(P.m, P.y), 4) if P is not None else None)
        out[sp]["use"] = bool(P is not None and out[sp]["brier_fit_lodo"] < out[sp]["brier_market"])   # only when it beats the market out of sample
        so = x.model >= .5
        pm, pk, won = np.where(so, x.model, 1 - x.model), np.where(so, x.market, 1 - x.market), np.where(so, x.y, 1 - x.y)
        for lab, m in (("model60", pm >= .6), ("model60_market55", (pm >= .6) & (pk >= .55)), ("agree", pk >= .5), ("disagree", pk < .5)):
            out[sp][lab] = dict(n=int(m.sum()), hit=round(float(won[m].mean()), 3) if m.sum() else None, said=round(float(pm[m].mean()), 3) if m.sum() else None)
    save_cal("real_lines", out)
    return out


def grade_picks():
    p = ROOT / "logs" / "picks.jsonl"
    if not p.exists():
        return "no picks logged yet"
    seen, L = set(), []
    from .odds import MARKET
    rev = {sp: {v: k for k, v in m.items()} for sp, m in MARKET.items()}
    for line in p.read_text().splitlines():
        pk = json.loads(line)
        key = (pk["event"], pk["market"], pk["player"], pk["side"], pk["line"])
        if key in seen or not pk.get("player"):
            continue
        seen.add(key)
        stat = rev.get(pk["sport"], {}).get(pk["market"])
        if not stat:
            continue
        date = _et_date(pk["start"])
        if not _finished(pk["start"]):
            L.append(f"{pk['pick']}: not finished yet")
            continue
        v, note = actual(pk["sport"], pk["player"], stat, date, _teams_from_game(pk["sport"], pk["game"]))
        L.append(f"{pk['pick']}: {outcome(v, pk['side'], pk['line']).upper()} ({v if v is not None else '-'}; {note})")
    return "\n".join(L) or "nothing to grade"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", choices=["nba", "nfl"])
    ap.add_argument("--player"); ap.add_argument("--stat"); ap.add_argument("--line", type=float)
    ap.add_argument("--side", default="over"); ap.add_argument("--date"); ap.add_argument("--team", nargs="*")
    ap.add_argument("--scans", action="store_true"); ap.add_argument("--picks", action="store_true")
    ap.add_argument("--fit", action="store_true", help="with --scans: refit the real-line calibration the apps show (calibration/real_lines.json)")
    a = ap.parse_args(argv)
    if a.scans:
        G = grade_scans()
        if a.sport and not G.empty:
            G = G[G.sport == a.sport]
        print(record_text(G))
        if a.fit and not G.empty:
            F = fit_real_lines(G)
            for sp, f in F.items():
                print(f"real-line calibration {sp}: " + (f"{f['n']} lines, weights market/model/intercept {f['w']}; leave-one-day-out Brier "
                      f"{f['brier_fit_lodo']} vs market {f['brier_market']} vs model {f['brier_model']} -> " + ("in use" if f.get("use") else "not used: the market alone is better")
                      + f"; model 60%+ sides hit {f['model60']['hit']} on {f['model60']['n']} (said {f['model60']['said']})" if "w" in f else f.get("note", "")))
        return
    if a.picks:
        print(grade_picks())
        return
    if not (a.sport and a.player and a.stat and a.date):
        ap.error("need --sport --player --stat --date (and --line/--side to get won/lost), or --scans / --picks")
    v, note = actual(a.sport, a.player, a.stat, a.date, a.team)
    res = outcome(v, a.side, a.line) if a.line is not None else "-"
    print(f"{a.player} {a.stat} on {a.date}: {v if v is not None else 'no result'} ({note})" +
          (f" -> {a.side} {a.line:g}: {res.upper()}" if a.line is not None else ""))


if __name__ == "__main__":
    main()
