"""Same-game links between bet legs, measured on past games (NBA box scores; nflverse weekly player stats).

Each player's stat in a past game is compared with what he had been doing going in (the average of his previous games:
15 in the NBA, 8 in the NFL). Game results are compared with the closing market (total, spread). What's left over
(the "residual") says whether he ran hot or cold that night. Two legs from the same game are linked by the correlation
of their residuals: in games like this, when one ran hot, did the other run hot too?

Each pair's estimate blends:
  (a) the two players' own shared games (n_pair), and
  (b) every similar pair in the data (same position group, similar volume going in, same relationship: teammates,
      opponents, or the same player's two stats), pooled across the league (n_pool, usually thousands),
weighted n_pair : K (K = 30), so a handful of shared games can't swing it. Legs from different games are independent.

    python -m pickcheck.corr --sport nba --a "Stephen Curry:pts" --b "Draymond Green:ast"
    python -m pickcheck.corr --sport nfl --a "Aaron Rodgers:pass_yds" --b "DK Metcalf:rec_yds"
    python -m pickcheck.corr --sport nfl --a "Trevor Lawrence:pass_yds" --b "game:total"

Only uses information that exists after the games in question were played (it measures how outcomes moved together;
it never feeds a game's own result into a pre-game number).
"""
from __future__ import annotations

import argparse
import os
import time

import numpy as np
import pandas as pd

from .common import path
from .findname import best_match

K_SHRINK = 30
NBA_STATS = ["pts", "reb", "ast", "fg3", "stl", "blk", "tov", "pra", "pr", "pa", "ra"]
NFL_STATS = ["pass_yds", "pass_att", "completions", "rush_yds", "rush_att", "rec_yds", "rec", "atd"]
GAME_VARS = {"total": "total_res", "team_total": "teampts_res", "spread": "margin_res", "moneyline": "margin_res"}
REFRESH_H = 6.0


# ---------------------------------------------------------------- residual tables

def _fresh(p, hours=REFRESH_H):
    return os.path.exists(p) and time.time() - os.path.getmtime(p) < hours * 3600


def _roll(d, key, cols, window, minp):
    d = d.sort_values([key, "date"])
    g = d.groupby(key, sort=False)
    for c in cols:
        d["exp_" + c] = g[c].transform(lambda s: s.shift(1).rolling(window, min_periods=minp).mean())
        d["res_" + c] = d[c] - d["exp_" + c]
    return d


def nba_tables():
    """(players, games): per player-game residuals, and per team-game residuals vs the closing line."""
    p_pl, p_gm = path("nba", "corr_players.parquet"), path("nba", "corr_games.parquet")
    if _fresh(p_pl) and _fresh(p_gm):
        return pd.read_parquet(p_pl), pd.read_parquet(p_gm)
    from . import teams as T
    from .nba import data as D
    y = D.season_label()
    d = D.player_box([y - 2, y - 1, y])
    d = d[d.played].copy()
    d["pra"] = d.pts + d.reb + d.ast; d["pr"] = d.pts + d.reb; d["pa"] = d.pts + d.ast; d["ra"] = d.reb + d.ast
    d = d[["game_id", "date", "team", "opp", "pid", "athlete_display_name", "pos", "min"] + NBA_STATS].rename(
        columns={"athlete_display_name": "name"})
    d = _roll(d, "pid", NBA_STATS + ["min"], 15, 5)
    d["pid"] = d.pid.astype("int64")
    d.reset_index(drop=True).to_parquet(p_pl)

    tb = D.team_box([y - 2, y - 1, y])
    tb = tb[tb.season_type.isin([2, 3])][["game_id", "game_date", "team_abbreviation", "team_display_name", "team_home_away",
                                          "team_score", "opponent_team_abbreviation", "opponent_team_score"]].copy()
    tb.columns = ["game_id", "date", "team", "team_name", "ha", "pts", "opp", "opp_pts"]
    tb["date"] = pd.to_datetime(tb.date)
    hl = D.hist_lines()
    hl["home"] = hl.Home.map(lambda s: T.find("nba", s)); hl["away"] = hl.Away.map(lambda s: T.find("nba", s))
    hl = hl.dropna(subset=["home", "OU", "Spread"]).drop_duplicates(["date", "home"])
    tb["home"] = np.where(tb.ha == "home", tb.team, tb.opp)
    g = tb.merge(hl[["date", "home", "OU", "Spread"]], on=["date", "home"], how="left")
    exp_margin = np.where(g.ha == "home", g.Spread, -g.Spread)    # Spread = expected home margin
    g["total_res"] = (g.pts + g.opp_pts) - g.OU
    g["margin_res"] = (g.pts - g.opp_pts) - exp_margin
    g["teampts_res"] = g.pts - (g.OU / 2 + exp_margin / 2)
    g = g.dropna(subset=["total_res"])[["game_id", "date", "team", "opp", "total_res", "margin_res", "teampts_res"]]
    g.reset_index(drop=True).to_parquet(p_gm)
    return d, g


def nfl_tables():
    p_pl, p_gm = path("nfl", "corr_players.parquet"), path("nfl", "corr_games.parquet")
    if _fresh(p_pl) and _fresh(p_gm):
        return pd.read_parquet(p_pl), pd.read_parquet(p_gm)
    from .nfl import data as ND
    from .nfl import yards as Y
    from .nfl.props import DATA
    S = ND.current_season()
    cols = ["player_id", "player_display_name", "position", "season", "week", "season_type", "game_id", "team", "opponent_team",
            "completions", "attempts", "passing_yards", "carries", "rushing_yards", "rushing_tds", "receptions",
            "receiving_yards", "receiving_tds"]
    W = []
    for y in range(S - 4, S + 1):
        f = f"{DATA}/stats_player_week_{y}.parquet"
        Y.fetch(f, f"{Y.BASE}/stats_player/stats_player_week_{y}.parquet")
        W.append(pd.read_parquet(f, columns=cols))
    w = pd.concat(W, ignore_index=True)
    w = w[w.position.isin(["QB", "RB", "FB", "WR", "TE"]) & w.season_type.isin(["REG", "POST"])].copy()
    w["position"] = w.position.replace({"FB": "RB"})
    w = w.rename(columns={"player_id": "pid", "player_display_name": "name", "position": "pos", "opponent_team": "opp",
                          "passing_yards": "pass_yds", "attempts": "pass_att", "rushing_yards": "rush_yds",
                          "carries": "rush_att", "receiving_yards": "rec_yds", "receptions": "rec"})
    w["atd"] = ((w.rushing_tds.fillna(0) + w.receiving_tds.fillna(0)) > 0).astype(float)
    for c in NFL_STATS:
        w[c] = w[c].fillna(0).astype(float)
    w["date"] = w.season * 100 + np.where(w.season_type == "POST", 30, 0) + w.week   # orderable stand-in for a date
    w = _roll(w[["game_id", "date", "season", "week", "team", "opp", "pid", "name", "pos"] + NFL_STATS], "pid", NFL_STATS, 8, 3)
    w.reset_index(drop=True).to_parquet(p_pl)

    g = ND.games(max_age_h=12.0)
    g = g.dropna(subset=["home_score", "away_score", "spread_line", "total_line"])
    rows = []
    for _, r in g.iterrows():
        for team, opp, pts, opp_pts, exp_m in ((r.home_team, r.away_team, r.home_score, r.away_score, r.spread_line),
                                               (r.away_team, r.home_team, r.away_score, r.home_score, -r.spread_line)):
            rows.append(dict(game_id=r.game_id, team=team, opp=opp, total_res=(pts + opp_pts) - r.total_line,
                             margin_res=(pts - opp_pts) - exp_m, teampts_res=pts - (r.total_line / 2 + exp_m / 2)))
    gm = pd.DataFrame(rows)
    gm.to_parquet(p_gm)
    return w, gm


def tables(sport):
    return nba_tables() if sport == "nba" else nfl_tables()


# ---------------------------------------------------------------- legs

def player_leg(sport, name, stat, teams=None):
    """Resolve a player (optionally limited to the teams in the leg's game) to his latest row in the table."""
    P, _ = tables(sport)
    cand = P if not teams else P[P.team.isin(teams)]
    cur = cand.sort_values("date").groupby("pid").tail(1)
    if cur.empty:
        return None
    i = best_match(name, cur.name)          # strict: a near-name (Aaron Jones for Aaron Rodgers) never passes
    if i is None:
        return None
    best = cur.loc[i]
    hist = P[P.pid == best.pid].sort_values("date")
    if sport == "nfl" and best.pos == "QB" and (hist.pass_att >= 15).sum() >= 2:
        hist = hist[hist.pass_att >= 15]          # a QB leg assumes he starts: relief cameos would understate him
    window = 15 if sport == "nba" else 8
    exp = float(hist[stat].tail(window).mean()) if stat in hist else float("nan")
    return dict(kind="player", pid=best.pid, name=best["name"], team=best.team, pos=best.pos, stat=stat, exp=exp,
                games=len(hist))


def game_leg(market, team=None):
    return dict(kind="game", market=market, team=team, var=GAME_VARS[market])


def _peers(P, leg, stat=None, band=(0.67, 1.5)):
    stat = stat or leg["stat"]
    e = leg["exp"]
    x = P[(P.pos == leg["pos"]) & P["res_" + stat].notna()]
    if leg["pos"] == "QB" and "exp_pass_att" in x:
        x = x[x.exp_pass_att >= 20]                # starting QBs only
    if e and e > 0:
        x = x[(x["exp_" + stat] >= band[0] * e) & (x["exp_" + stat] <= band[1] * e)]
    return x


def _r(a, b):
    m = np.isfinite(a) & np.isfinite(b)
    a, b = np.asarray(a)[m], np.asarray(b)[m]
    if len(a) < 5 or a.std() == 0 or b.std() == 0:
        return float("nan"), int(len(a))
    return float(np.corrcoef(a, b)[0, 1]), int(len(a))


def _shrink(r_pair, n_pair, r_pool):
    if not np.isfinite(r_pool):
        r_pool = 0.0
    if not np.isfinite(r_pair) or n_pair < 5:
        return r_pool
    return (n_pair * r_pair + K_SHRINK * r_pool) / (n_pair + K_SHRINK)


def pair_r(sport, A, B):
    """Correlation of the two legs' outcomes (in the 'stat higher' / 'team does better' direction), with details."""
    P, G = tables(sport)
    if A["kind"] == "game" and B["kind"] == "player":
        A, B = B, A
    if A["kind"] == "player" and B["kind"] == "player":
        sa, sb = A["stat"], B["stat"]
        if A["pid"] == B["pid"]:
            rel = "same player"
            pool = _peers(P, A)
            pool = pool[pool["res_" + sb].notna()]
            r_pool, n_pool = _r(pool["res_" + sa], pool["res_" + sb])
            own = P[(P.pid == A["pid"])]
            r_pair, n_pair = _r(own["res_" + sa], own["res_" + sb])
        else:
            rel = "teammates" if A["team"] == B["team"] else "opponents"
            pa = _peers(P, A)[["game_id", "team", "pid", "res_" + sa]].rename(columns={"res_" + sa: "a", "pid": "pid_a", "team": "team_a"})
            pb = _peers(P, B)[["game_id", "team", "pid", "res_" + sb]].rename(columns={"res_" + sb: "b", "pid": "pid_b", "team": "team_b"})
            m = pa.merge(pb, on="game_id")
            m = m[(m.pid_a != m.pid_b) & ((m.team_a == m.team_b) if rel == "teammates" else (m.team_a != m.team_b))]
            r_pool, n_pool = _r(m.a, m.b)
            xa = P[P.pid == A["pid"]][["game_id", "team", "res_" + sa]].rename(columns={"res_" + sa: "a", "team": "team_a"})
            xb = P[P.pid == B["pid"]][["game_id", "team", "res_" + sb]].rename(columns={"res_" + sb: "b", "team": "team_b"})
            mm = xa.merge(xb, on="game_id")
            mm = mm[(mm.team_a == mm.team_b) if rel == "teammates" else (mm.team_a != mm.team_b)]
            r_pair, n_pair = _r(mm.a, mm.b)
    elif A["kind"] == "player":          # player vs a game market
        rel = f"player vs {B['market']}"
        var = B["var"]
        pool = _peers(P, A)[["game_id", "team", "pid", "res_" + A["stat"]]]
        gm = G[["game_id", "team", var]]
        m = pool.merge(gm, on=["game_id", "team"])
        own_side = (B["team"] is None) or (B["team"] == A["team"]) or B["market"] == "total"
        sign = 1.0 if own_side else -1.0
        if B["market"] == "team_total" and not own_side:      # the opponent's points: use the opponent row
            m = pool.merge(gm.rename(columns={"team": "opp_team"}), on="game_id")
            m = m[m.opp_team != m.team]
            sign = 1.0
        r_pool, n_pool = _r(m["res_" + A["stat"]], sign * m[var])
        own = m[m.pid == A["pid"]]
        r_pair, n_pair = _r(own["res_" + A["stat"]], sign * own[var])
    else:                                # two game markets in the same game
        rel = f"{A['market']} vs {B['market']}"
        ga = G[["game_id", "team", A["var"]]].rename(columns={A["var"]: "a"})
        gb = G[["game_id", "team", B["var"]]].rename(columns={B["var"]: "b", "team": "team_b"})
        m = ga.merge(gb, on="game_id")
        same = (A["team"] == B["team"]) or A["market"] == "total" or B["market"] == "total"
        m = m[(m.team == m.team_b) if same else (m.team != m.team_b)]
        r_pool, n_pool = _r(m.a, m.b)
        r_pair, n_pair = float("nan"), 0
    r = _shrink(r_pair, n_pair, r_pool)
    return float(np.clip(r, -0.95, 0.95)), dict(relation=rel, r_pair=r_pair, n_pair=n_pair, r_pool=r_pool, n_pool=n_pool)


# ---------------------------------------------------------------- joint chance

def nearest_psd(R):
    w, V = np.linalg.eigh((R + R.T) / 2)
    w = np.clip(w, 1e-6, None)
    S = V @ np.diag(w) @ V.T
    d = np.sqrt(np.diag(S))
    return S / np.outer(d, d)


def joint_chance(ps, signs, R, n=400_000, seed=11):
    """Chance every leg wins. ps = each leg's chance, signs = +1 when the leg wins on a high outcome (over, team does
    better) and -1 on a low one (under), R = correlation of the outcomes. Gaussian copula, Monte Carlo."""
    from scipy.stats import norm
    k = len(ps)
    ps = np.asarray(ps, float)
    if k == 0 or not np.all(np.isfinite(ps)) or np.any((ps < 0) | (ps > 1)):
        raise ValueError(f"leg chances must be numbers between 0 and 1, got {list(ps)}")
    R = np.asarray(R, float)
    if np.allclose(R, np.eye(k)):
        return float(np.prod(ps))            # no links: the exact product, no simulation noise
    R = nearest_psd(R)
    Z = np.random.default_rng(seed).standard_normal((n, k)) @ np.linalg.cholesky(R).T
    c = norm.ppf(1 - np.asarray(ps, float))
    wins = (Z * np.asarray(signs, float)) > c
    return float(wins.all(axis=1).mean())


# ---------------------------------------------------------------- CLI

def _parse_side(sport, s):
    name, _, stat = s.rpartition(":")
    if name.lower() == "game":
        return game_leg("total")
    if name.lower().startswith("game "):          # "game MEM:spread"
        return game_leg(stat, name.split()[1].upper())
    return player_leg(sport, name, stat)


def main(argv=None):
    ap = argparse.ArgumentParser(description="Correlation between two same-game legs, from past games.")
    ap.add_argument("--sport", choices=["nba", "nfl"], required=True)
    ap.add_argument("--a", required=True, help='"Player Name:stat", "game:total" or "game MEM:spread"')
    ap.add_argument("--b", required=True)
    a = ap.parse_args(argv)
    A, B = _parse_side(a.sport, a.a), _parse_side(a.sport, a.b)
    if A is None or B is None:
        raise SystemExit("couldn't find one of the players in this sport's data")
    r, info = pair_r(a.sport, A, B)
    for L in (A, B):
        if L["kind"] == "player":
            print(f"{L['name']} ({L['team']}, {L['pos']}) {L['stat']}: going-in average {L['exp']:.1f} over his last games")
    print(f"Relation: {info['relation']}")
    print(f"  this pair's own games: r = {info['r_pair']:+.2f} over {info['n_pair']} games" if info["n_pair"] else "  this pair's own games: none")
    print(f"  similar pairs league-wide: r = {info['r_pool']:+.2f} over {info['n_pool']:,} pairs")
    print(f"  used: r = {r:+.2f} (pair weight {info['n_pair']} : league {K_SHRINK})")


if __name__ == "__main__":
    main()
