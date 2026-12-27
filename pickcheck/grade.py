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
from pathlib import Path

import numpy as np
import pandas as pd

from .common import ROOT, download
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
        # never Y.fetch here: it keeps an old copy forever, and Monday night's stats only come out around 5 AM ET Tuesday
        download(f"{Y.BASE}/stats_player/stats_player_week_{S}.parquet", Path(f), 1.0)
        w = pd.read_parquet(f)
        g = ND.games(max_age_h=6.0)
        _CACHE["nfl"] = (w, g)
    return _CACHE["nfl"]


NFL_VOL = {"pass_yds": "attempts", "pass_att": "attempts", "completions": "attempts", "rush_yds": "carries", "rush_att": "carries",
           "rec_yds": "targets", "rec": "targets"}
LAST_VOL = {}       # the last `actual` call's minutes (NBA) or attempts / carries / targets (NFL), for the Results view


def actual(sport, player, stat, date, teams=None):
    """(value, note). value None = no game / didn't play / not in the data yet."""
    date = pd.Timestamp(date)
    LAST_VOL.clear()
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
        LAST_VOL["v"] = float(r["min"])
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
        if stat in NFL_VOL and pd.notna(r.get(NFL_VOL[stat])):
            LAST_VOL["v"] = float(r[NFL_VOL[stat]])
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
    """One row per posted line. model and market are from the first pull, the fair test of one against the other. When the board
    was re-run before tip-off, t_model / t_market / t_news hold the last version shown before the game: the app's own call."""
    rows, seen, tip = [], set(), {}
    files = sorted(glob.glob(str(ROOT / "logs" / "scans" / "*.json")))        # oldest first: the earliest scan of a line counts
    scans = [json.load(open(f)) for f in files]
    for s in scans:
        if s.get("rerun"):
            for r in s["rows"]:
                if r.get("start") and datetime.fromisoformat(s["at"]) < datetime.fromisoformat(r["start"].replace("Z", "+00:00")):
                    tip[(s["sport"], str(_et_date(r["start"])), r["player"], r["stat"], r["line"])] = r
    for s in scans:
        if s.get("sport") in ("soccer", "eplbook") or s.get("rerun"):       # soccer: model-only lines (no book price), graded by grade_soccer
            continue
        for r in s["rows"]:
            date = _et_date(r["start"]) if r.get("start") else _et_date(s["at"])
            if not _finished(r.get("start"), date):
                continue                      # not played yet (or still going)
            if r.get("model") is None or r.get("market") is None:   # e.g. touchdown scans keep only the market's price
                continue
            key = (s["sport"], str(date), r["player"], r["stat"], r["line"])
            if key in seen:                   # the same line scanned twice counts once
                continue
            seen.add(key)
            v, note = actual(s["sport"], r["player"], r["stat"], date, _teams_from_game(s["sport"], r["game"]))
            if v is None or v == r["line"]:
                continue
            rows.append(dict(sport=s["sport"], date=str(date), player=r["player"], stat=r["stat"], line=r["line"],
                             y=float(v > r["line"]), model=r["model"], market=r["market"], blend=r["blend"], actual=v, game=r.get("game"),
                             mean=r.get("mean"), vol=r.get("min_proj"), vol_act=LAST_VOL.get("v"), raw=r.get("model_raw")))
            t = tip.get(key)
            if t:
                rows[-1].update(t_model=t["model"], t_market=t["market"], t_news=bool(t.get("news")), t_mean=t.get("mean"), t_vol=t.get("min_proj"))
    return pd.DataFrame(rows)


# ---------------------------------------------------------------- soccer board lines (model only) and the Results view
def _fpl_live(gw):
    key = ("fpl", gw)
    if key not in _CACHE:
        from .soccer import players as SPL
        L = SPL.live(int(gw), False)
        _CACHE[key] = {e["id"]: e for e in (L or {}).get("elements", [])}
    return _CACHE[key]


def _laliga_games(league="La Liga"):
    if ("hl", league) not in _CACHE:
        from .soccer import players_hl as HLP
        _CACHE[("hl", league)] = HLP.player_games(league)
    return _CACHE[("hl", league)]


def soccer_actual(r):
    """(value, note) for a saved soccer board line: Premier League from FPL's gameweek data, La Liga from the cached
    Highlightly box scores. None = not played yet, didn't play (books void it) or not in the data yet."""
    pid, stat = str(r.get("pid") or ""), r["stat"]
    if pid.startswith("hl"):
        G = _laliga_games()
        if G is None or G.empty:
            return None, "no La Liga box scores cached"
        d = pd.Timestamp(r["start"])
        d = d.tz_localize("UTC") if d.tzinfo is None else d.tz_convert("UTC")
        x = G[(G.id == int(pid[2:])) & ((G.date - d).abs() <= pd.Timedelta(hours=8))]
        if x.empty:
            return None, "that box score isn't cached yet (python -m pickcheck.soccer.highlightly --pull)"
        z = x.iloc[0]
        if not z.minutes or z.minutes <= 0:
            return None, "didn't play"
        v = {"goals": z.goals, "assists": z.assists, "ga": z.goals + z.assists, "card": z.cards, "sot": z.sot, "shots": z.shots}.get(stat)
        return (None if v is None else float(v)), "Highlightly box score"
    if not r.get("gw"):
        return None, "no gameweek"
    e = _fpl_live(int(r["gw"])).get(int(pid)) if pid.isdigit() else None
    if not e:
        return None, "not in FPL's gameweek data yet"
    st = e.get("stats") or {}
    if len(e.get("explain") or []) > 1:
        return None, "two matches that gameweek"
    if not st.get("minutes"):
        return None, "didn't play"
    v = {"goals": st.get("goals_scored", 0), "assists": st.get("assists", 0), "ga": st.get("goals_scored", 0) + st.get("assists", 0),
         "card": st.get("yellow_cards", 0) + st.get("red_cards", 0), "tackles": st.get("tackles"), "saves": st.get("saves")}.get(stat)
    if v is None and stat in ("sot", "shots") and r.get("hl"):          # FPL has no shots: the Highlightly box score, once it's pulled
        G = _laliga_games("Premier League")
        d = pd.Timestamp(r["start"]).tz_convert("UTC")
        x = G[(G.id == int(r["hl"])) & ((G.date - d).abs() <= pd.Timedelta(hours=8))] if G is not None and not G.empty else pd.DataFrame()
        if x.empty:
            return None, "that box score isn't cached yet (python -m pickcheck.soccer.highlightly --pull --league \"Premier League\")"
        return float(x.iloc[0][stat]), "Highlightly box score"
    return (None if v is None else float(v)), "FPL"


def grade_soccer():
    """Every saved soccer board line (logs/scans/soccer_*.json) whose match is over: the model's chance and what happened."""
    rows, seen = [], set()
    now = datetime.now(timezone.utc)
    for f in sorted(glob.glob(str(ROOT / "logs" / "scans" / "soccer_*.json"))):
        s = json.load(open(f))
        for r in s.get("rows", []):
            if not r.get("start") or now < datetime.fromisoformat(r["start"].replace("Z", "+00:00")) + timedelta(hours=3):
                continue
            date = _et_date(r["start"])
            key = (str(date), r.get("pid"), r["stat"], r["line"])
            if key in seen:
                continue
            seen.add(key)
            try:
                v, _ = soccer_actual(r)
            except Exception:
                v = None
            if v is None:
                continue
            rows.append(dict(sport="soccer", date=str(date), player=r["player"], stat=r["stat"], line=r["line"], y=float(v > r["line"]),
                             model=r["model"], market=np.nan if r.get("market") is None else r["market"], blend=r.get("blend") or r["model"], actual=v,
                             mean=r.get("mean"), vol=r.get("min_proj"), game=r.get("game")))
    return pd.DataFrame(rows)


CLOSE = (0.35, 0.65)    # owner, Dec 20, 2026: only lines priced near even (about -185 to +185); a -1000 line says nothing
RULE_FROM = "2026-12-22"   # the day "both at 55%+" replaced "model 60%+ and books 55%+"; earlier days are re-scored under it


def _wilson_hi(k, n, z=1.645):
    if n == 0:
        return 1.0
    p = k / n
    return (p + z * z / (2 * n) + z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def _is_paused(k):
    """One kind's graded lines -> is its YES paused? Yes when its lean clearly loses (20+ lines, the 90% upper bound under 50%),
    or when 20+ lines that met the YES rule have shown they aren't 55% shots, which is what a YES claims."""
    n, h, w = len(k), int(k.hit.sum()), k[k.would]
    return bool((n >= 20 and _wilson_hi(h, n) < 0.5) or (len(w) >= 20 and _wilson_hi(int(w.hit.sum()), len(w)) < 0.55))


def results_frame(G, window=28):
    """The app's call on every close graded line, under today's rule and corrections: the side the real chance leaned (three
    parts books, one part model; soccer: the model alone, no price is pulled), and whether that side hit. would = the line met
    the YES rule; yes = the app said YES, so not on a day its kind was paused (judged on the days before it only)."""
    from . import lean as LN
    from .common import MARKET_AT, MODEL_AT, YES_AT
    from .pricing import blend
    if G is None or G.empty:
        return pd.DataFrame()
    x = G.copy()
    x["mod"] = LN.history(x)
    x["news"] = False
    if "t_model" in x:                                        # the board was re-run before tip: the last version shown is the call
        k = x.t_model.notna()
        for a, b in (("mod", "t_model"), ("market", "t_market"), ("mean", "t_mean"), ("vol", "t_vol")):
            x.loc[k, a] = x.loc[k, b].astype(float)
        x.loc[k, "news"] = x.loc[k, "t_news"].astype(bool)
    ref = np.where(x.market.notna(), x.market, x.model)       # the book's price; soccer: the model's chance
    x = x[(ref >= CLOSE[0]) & (ref <= CLOSE[1])].copy()
    if x.empty:
        return x
    priced = x.market.notna().values
    real = np.array([blend(a, b) if k else a for a, b, k in zip(x["mod"], x.market, priced)], dtype=float)
    over = real >= 0.5
    flip = lambda v: np.where(over, v, 1 - v)
    x["side"] = np.where(over, "over", "under")
    x["p"], x["m"], x["pm"], x["hit"] = flip(real), np.where(priced, flip(x.market.astype(float)), np.nan), flip(x["mod"]), flip(x.y)
    yes_ok = (x.sport != "soccer") | over                      # soccer props are yes-only bets: a "no" lean is never a YES call
    eps = 1e-9
    x["would"] = np.where(priced, (x.m >= MARKET_AT - eps) & (x.pm >= MODEL_AT - eps), x.pm >= YES_AT - eps) & yes_ok
    x["yes"], d = x.would, pd.to_datetime(x.date)
    for day in sorted(d.unique()):
        past, now = x[(d < day) & (d > day - pd.Timedelta(days=window))], d == day
        for (sp, st, sd), k in past.groupby(["sport", "stat", "side"]):
            if _is_paused(k):
                x.loc[now & (x.sport == sp) & (x.stat == st) & (x.side == sd), "yes"] = False
    x["kind"] = np.where(x.would, np.where(~x.yes, "paused", np.where(priced, "both 55%+", "model only (no price)")),
                         np.where(priced, np.where(x.m >= MARKET_AT, "books yes, model no", np.where(x.pm >= YES_AT, "model yes, books no", "too close")),
                                  np.where(x.pm < YES_AT, "under 60%", "leaned no (no bet)")))
    return x


def results(G, days=14, window=28):
    """The Results view's data: the last `days` days of close lines, each kind's record over the last `window` days, and
    the kinds where YES is paused (20+ close lines and the lean clearly under 50%: the 90% upper bound below it)."""
    x = results_frame(G)
    out = dict(window=list(CLOSE), rule="YES = the books and the model both at 55%+ on the same side", rule_from=RULE_FROM, lines=[], kinds=[], paused=[], types={})
    if x.empty:
        return out
    d = pd.to_datetime(x.date)
    last = d.max()
    recent = x[d > last - pd.Timedelta(days=days)].sort_values(["date", "player"], ascending=[False, True])
    r_ = lambda v, n=3: None if v is None or (isinstance(v, float) and not np.isfinite(v)) else round(float(v), n)
    ex = lambda z, k: r_(getattr(z, k, None), 1)       # what the model expected, and the minutes or volume it expected vs got
    out["lines"] = [[z.sport, z.date, z.player, z.stat, r_(z.line, 1), z.side, r_(z.p), r_(z.m), int(bool(z.yes)), r_(z.actual, 1), int(z.hit), z.kind, z.game,
                     ex(z, "mean"), ex(z, "vol"), ex(z, "vol_act"), r_(z.pm), int(bool(z.news))] for z in recent.itertuples()]
    w = x[d > last - pd.Timedelta(days=window)]
    for (sp, st, sd), k in w.groupby(["sport", "stat", "side"]):
        n, h, y, paused = len(k), int(k.hit.sum()), k[k.would], _is_paused(k)      # would-be calls count here, so a paused kind can come back
        out["kinds"].append(dict(sport=sp, stat=st, side=sd, n=n, hit=r_(h / n), said=r_(k.p.mean()), mkt=r_(k.m.mean()) if k.m.notna().any() else None,
                                 yes_n=int(len(y)), yes_hit=int(y.hit.sum()), paused=paused))
        if paused:
            out["paused"].append([sp, st, sd, n, r_(h / n)])
    for (sp, kd), k in w.groupby(["sport", "kind"]):
        out["types"].setdefault(sp, {})[kd] = dict(n=int(len(k)), hit=r_(k.hit.mean()), said=r_(k.p.mean()))
    for sp, k in w[w.news & w.yes].groupby("sport"):           # calls made on a number taken before the news: tracked on their own
        out["types"].setdefault(sp, {})["late news"] = dict(n=int(len(k)), hit=r_(k.hit.mean()), said=r_(k.p.mean()))
    out["kinds"].sort(key=lambda z: (z["sport"], -z["n"]))
    out["first"], out["last"] = str(d.min().date()), str(last.date())
    return out


def results_all(log=None):
    """Results for every sport: the graded book lines (NBA, NFL) plus the graded soccer board lines. Saves the kinds and
    the paused list to calibration/kinds.json, which the command line reads."""
    from .common import save_cal
    parts = []
    try:
        parts.append(grade_scans())
    except Exception as e:
        if log:
            log(f"results: book lines failed ({type(e).__name__}: {e})")
    try:
        parts.append(grade_soccer())
    except Exception as e:
        if log:
            log(f"results: soccer lines failed ({type(e).__name__}: {e})")
    parts = [p for p in parts if p is not None and not p.empty]
    R = results(pd.concat(parts, ignore_index=True) if parts else pd.DataFrame())
    try:
        save_cal("kinds", dict(kinds=R["kinds"], paused=R["paused"], window=R["window"], rule=R["rule"], last=R.get("last")))
    except Exception:
        pass
    return R


def results_text(R):
    L = [f"RESULTS on close lines (priced {R['window'][0]:.0%}-{R['window'][1]:.0%}; soccer by the model's chance), {R.get('first', '?')} to {R.get('last', '?')}"]
    for sp, T in sorted(R.get("types", {}).items()):
        L.append(f"  {sp}: " + "; ".join(f"{k}: {v['hit']:.0%} of {v['n']} (said {v['said']:.0%})" for k, v in T.items()))
    L.append("By kind (last 28 days; the side the real chance leaned):")
    for k in R.get("kinds", []):
        L.append(f"  {k['sport']} {k['stat']} {k['side']}: {k['hit']:.0%} of {k['n']} (said {k['said']:.0%})" + (f", YES {k['yes_hit']}-{k['yes_n'] - k['yes_hit']}" if k["yes_n"] else "")
                 + ("  << YES PAUSED" if k["paused"] else ""))
    return "\n".join(L)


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
    if "raw" in G and G.raw.notna().sum() >= 20:              # is taking out the standing lean (pickcheck/lean.py) still helping?
        x = G[G.raw.notna()]
        L.append(f"  Lean taken out ({len(x)} lines since Dec 22): Brier {_brier(x.raw, x.y):.4f} before, {_brier(x.model, x.y):.4f} after")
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
    ap.add_argument("--results", action="store_true", help="the Results view's numbers: close lines only, by kind, with the paused kinds "
                                                          "(saves calibration/kinds.json; soccer board lines included)")
    a = ap.parse_args(argv)
    if a.results:
        print(results_text(results_all(print)))
        return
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
