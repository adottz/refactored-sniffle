#!/usr/bin/env python3
"""
NFL YARDAGE + RECEPTIONS ENGINE v1  (built Sept 30, 2026 for Betting System v3.2)
------------------------------------------------------------------------------
Markets: receiving yards, receptions, rushing yards (RB/QB/WR), passing yards (QB).
For each player-game the engine builds a full distribution by simulation, using only games played before that week:
  targets    ~ NegBin(mean = target share x projected team targets, dispersion k)
  receptions ~ Binomial(targets, catch rate)
  rec yards  = sum over catches of per-catch yards drawn from the position's real per-catch distribution
               (nflverse play-by-play 2019-2025), scaled to the player's yards per catch x opponent factor
  carries    ~ NegBin(mean = carry share x projected team carries); rush yards = sum of per-carry yards (same idea)
  QB passing: attempts ~ NegBin(projected team attempts); completions ~ Binomial; yards = sum per-completion yards
Shares and rates are exponentially weighted over the player's games (this season and last), shrunk toward position priors.
Team volume (targets, carries, attempts) = linear model on the team's recent volume, the opponent's, the spread and the total,
fit only on seasons before the one being predicted.
Data: nflverse weekly player stats, snap counts, players, schedules/lines and play-by-play (public GitHub releases).
Usage:  python3 yards_engine.py --season 2026 --week 4        -> yards_board_2026_w4.json (+ .csv)
        python3 yards_engine.py --validate                     -> walk-forward check on 2023-2025, weeks 3-18
"""
import argparse, os, json, urllib.request
import numpy as np, pandas as pd

BASE = "https://github.com/nflverse/nflverse-data/releases/download"
SKILL = ["QB", "RB", "FB", "WR", "TE"]
QS = [0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975]
P = dict(delta=0.92, carry=0.60, newteam=0.60,          # recency decay per player game, last-season carry, new-team discount
         k_share=0.5, k_catch=25.0, k_ypr=20.0, k_ypc=25.0, k_comp=120.0, k_ypcomp=120.0,  # prior strengths (games / plays); tuned on 2021-2022
         k_def=150.0)                                     # opponent factor prior (plays)


def fetch(path, url):
    if not os.path.exists(path):
        urllib.request.urlretrieve(url, path)


def load(first, last, data, refresh_current=None):
    os.makedirs(data, exist_ok=True)
    if refresh_current:
        for f in [f"stats_player_week_{refresh_current}.parquet", f"snap_counts_{refresh_current}.parquet", "games.csv"]:
            if os.path.exists(os.path.join(data, f)):
                os.remove(os.path.join(data, f))
    fetch(f"{data}/games.csv", f"{BASE}/schedules/games.csv")
    fetch(f"{data}/players.parquet", f"{BASE}/players/players.parquet")
    W, SN = [], []
    for y in range(first, last + 1):
        fetch(f"{data}/stats_player_week_{y}.parquet", f"{BASE}/stats_player/stats_player_week_{y}.parquet")
        fetch(f"{data}/snap_counts_{y}.parquet", f"{BASE}/snap_counts/snap_counts_{y}.parquet")
        W.append(pd.read_parquet(f"{data}/stats_player_week_{y}.parquet", columns=[
            "player_id", "player_display_name", "position", "season", "week", "season_type", "game_id", "team", "opponent_team",
            "completions", "attempts", "passing_yards", "carries", "rushing_yards", "receptions", "targets", "receiving_yards"]))
        SN.append(pd.read_parquet(f"{data}/snap_counts_{y}.parquet", columns=["game_id", "season", "game_type", "week", "pfr_player_id", "player", "position", "team", "opponent", "offense_snaps"]))
    W = pd.concat(W, ignore_index=True); W = W[W.season_type == "REG"].drop(columns="season_type")
    SN = pd.concat(SN, ignore_index=True); SN = SN[(SN.game_type == "REG") & (SN.offense_snaps > 0)]
    pl = pd.read_parquet(f"{data}/players.parquet", columns=["gsis_id", "pfr_id", "display_name", "position"])
    SN = SN.merge(pl[["gsis_id", "pfr_id"]].dropna().drop_duplicates("pfr_id"), left_on="pfr_player_id", right_on="pfr_id", how="left")
    g = pd.read_csv(f"{data}/games.csv"); g = g[g.game_type == "REG"].copy()
    return W, SN, g, pl


def player_games(W, SN):
    """One row per skill player-game where he took an offensive snap (or recorded an offensive stat)."""
    W = W[W.position.isin(SKILL)].copy()
    W["position"] = W.position.replace({"FB": "RB"})
    sn = SN[SN.position.isin(SKILL) & SN.gsis_id.notna()][["game_id", "gsis_id", "team", "offense_snaps", "position", "player"]].rename(
        columns={"gsis_id": "player_id", "position": "sn_pos", "player": "sn_name"})
    sn["sn_pos"] = sn.sn_pos.replace({"FB": "RB"})
    m = W.merge(sn, on=["game_id", "player_id", "team"], how="outer")
    # rows from snaps only (played, no stat line): zeros
    for c in ["completions", "attempts", "passing_yards", "carries", "rushing_yards", "receptions", "targets", "receiving_yards"]:
        m[c] = m[c].fillna(0)
    m["position"] = m.position.fillna(m.sn_pos)
    m["player_display_name"] = m.player_display_name.fillna(m.sn_name)
    gi = m.game_id.str.split("_", expand=True)
    m["season"] = m.season.fillna(gi[0].astype(int)); m["week"] = m.week.fillna(gi[1].astype(int))
    m = m[m.position.isin(["QB", "RB", "WR", "TE"])]
    # opponent from game id
    away, home = gi[2], gi[3]
    m["opponent_team"] = m.opponent_team.fillna(pd.Series(np.where(m.team == home, away, home), index=m.index))
    m["season"] = m.season.astype(int); m["week"] = m.week.astype(int)
    m["played"] = (m.offense_snaps.fillna(0) > 0) | (m.targets + m.carries + m.attempts > 0)
    m = m[m.played].drop(columns=["sn_pos", "sn_name"])
    return m.sort_values(["season", "week", "game_id", "team", "player_id"]).reset_index(drop=True)


def team_games(pg, g):
    t = pg.groupby(["season", "week", "game_id", "team", "opponent_team"]).agg(
        T_tgt=("targets", "sum"), T_car=("carries", "sum"), T_att=("attempts", "sum"),
        T_recyd=("receiving_yards", "sum"), T_rushyd=("rushing_yards", "sum"), T_passyd=("passing_yards", "sum"),
        T_rec=("receptions", "sum"), T_comp=("completions", "sum")).reset_index()
    h = g[["game_id", "home_team", "away_team", "spread_line", "total_line"]]
    t = t.merge(h, on="game_id", how="left")
    t["spread"] = np.where(t.team == t.home_team, t.spread_line, -t.spread_line)  # + = this team favored
    t["total"] = t.total_line
    # what the opponent allowed in this game
    opp = t[["game_id", "team", "T_tgt", "T_car", "T_att", "T_recyd", "T_rushyd", "T_passyd", "T_rec", "T_comp"]].rename(
        columns=lambda c: c if c in ("game_id",) else ("opp_team" if c == "team" else "A_" + c[2:]))
    t = t.merge(opp, left_on=["game_id", "opponent_team"], right_on=["game_id", "opp_team"], how="left").drop(columns="opp_team")
    return t


# ------------------------------------------------------------------ walk-forward features
def _ew(hist, key, target_season, cur_team=None):
    """Exponentially weighted sums per key over games before the target (hist already filtered)."""
    h = hist.sort_values(["season", "week"]).copy()
    h["k"] = h.groupby(key).cumcount(ascending=False)
    w = P["delta"] ** h.k * P["carry"] ** (target_season - h.season)
    if cur_team is not None:
        w = w * np.where(h.team == h[key].map(cur_team), 1.0, P["newteam"])
    h["w"] = w
    return h


def features(pg, tg, S, Wk, league):
    """Features for every player whose team plays (or could play) in week Wk of season S, using games before it."""
    hist = pg[((pg.season == S) & (pg.week < Wk)) | (pg.season == S - 1)]
    th = tg[((tg.season == S) & (tg.week < Wk)) | (tg.season == S - 1)]
    last = hist.sort_values(["season", "week"]).groupby("player_id").tail(1).set_index("player_id")
    cur_team = last.team
    h = _ew(hist.merge(th[["game_id", "team", "T_tgt", "T_car", "T_att"]], on=["game_id", "team"], how="left"), "player_id", S, cur_team)
    for c in ["targets", "receptions", "receiving_yards", "carries", "rushing_yards", "attempts", "completions", "passing_yards", "T_tgt", "T_car", "T_att"]:
        h["w_" + c] = h.w * h[c]
    agg = h.groupby("player_id").agg(**{c: ("w_" + c, "sum") for c in ["targets", "receptions", "receiving_yards", "carries", "rushing_yards",
                                                                        "attempts", "completions", "passing_yards", "T_tgt", "T_car", "T_att"]},
                                     wsum=("w", "sum"), n_cur=("season", lambda s: int((s == S).sum())), n_all=("season", "size"))
    X = agg.join(last[["player_display_name", "position", "team", "season", "week"]].rename(columns={"season": "last_season", "week": "last_week"}))
    pos = X.position
    s0t = pos.map(league["share_tgt"]); s0c = pos.map(league["share_car"])
    X["tgt_share"] = (X.targets + P["k_share"] * league["team_tgt"] * s0t) / (X.T_tgt + P["k_share"] * league["team_tgt"])
    X["car_share"] = (X.carries + P["k_share"] * league["team_car"] * s0c) / (X.T_car + P["k_share"] * league["team_car"])
    X["catch"] = (X.receptions + P["k_catch"] * pos.map(league["catch"])) / (X.targets + P["k_catch"])
    X["ypr"] = (X.receiving_yards + P["k_ypr"] * pos.map(league["ypr"])) / (X.receptions + P["k_ypr"])
    X["ypc"] = (X.rushing_yards + P["k_ypc"] * pos.map(league["ypc"])) / (X.carries + P["k_ypc"])
    X["comp"] = (X.completions + P["k_comp"] * league["comp"]) / (X.attempts + P["k_comp"])
    X["ypcomp"] = (X.passing_yards + P["k_ypcomp"] * league["ypcomp"]) / (X.completions + P["k_ypcomp"])
    X["att_share"] = X.attempts / X.T_att.replace(0, np.nan)
    # team and defense
    tt = _ew(th, "team", S)
    for c in ["T_tgt", "T_car", "T_att", "A_tgt", "A_car", "A_att", "A_recyd", "A_rushyd", "A_passyd", "A_rec", "A_comp"]:
        tt["w_" + c] = tt.w * tt[c]
    ta = tt.groupby("team").agg(**{c: ("w_" + c, "sum") for c in ["T_tgt", "T_car", "T_att", "A_tgt", "A_car", "A_att", "A_recyd", "A_rushyd", "A_passyd", "A_rec", "A_comp"]}, wsum=("w", "sum"))
    team = pd.DataFrame(index=ta.index)
    for c in ["T_tgt", "T_car", "T_att", "A_tgt", "A_car", "A_att"]:
        team["pg_" + c] = ta[c] / ta.wsum
    kd = P["k_def"]
    team["def_ypt"] = ((ta.A_recyd + kd * league["ypt_all"]) / (ta.A_tgt + kd)) / league["ypt_all"]
    team["def_ypc"] = ((ta.A_rushyd + kd * league["ypc_all"]) / (ta.A_car + kd)) / league["ypc_all"]
    team["def_ypa"] = ((ta.A_passyd + kd * league["ypa_all"]) / (ta.A_att + kd)) / league["ypa_all"]
    return X.reset_index(), team.reset_index()


def league_priors(pg, tg, seasons):
    p = pg[pg.season.isin(seasons)]
    t = tg[tg.season.isin(seasons)]
    L = {}
    L["team_tgt"] = t.T_tgt.mean(); L["team_car"] = t.T_car.mean()
    L["share_tgt"] = (p.groupby("position").targets.sum() / p.groupby("position").size() / L["team_tgt"]).to_dict()
    L["share_car"] = (p.groupby("position").carries.sum() / p.groupby("position").size() / L["team_car"]).to_dict()
    L["catch"] = (p.groupby("position").receptions.sum() / p.groupby("position").targets.sum()).to_dict()
    L["ypr"] = (p.groupby("position").receiving_yards.sum() / p.groupby("position").receptions.sum()).to_dict()
    L["ypc"] = (p.groupby("position").rushing_yards.sum() / p.groupby("position").carries.sum()).to_dict()
    q = p[p.position == "QB"]
    L["comp"] = q.completions.sum() / q.attempts.sum(); L["ypcomp"] = q.passing_yards.sum() / q.completions.sum()
    L["ypt_all"] = t.T_recyd.sum() / t.T_tgt.sum(); L["ypc_all"] = t.T_rushyd.sum() / t.T_car.sum(); L["ypa_all"] = t.T_passyd.sum() / t.T_att.sum()
    for k in ("share_tgt", "share_car", "catch", "ypr", "ypc"):
        L[k] = {kk: float(v) for kk, v in L[k].items()}
    return {k: (float(v) if not isinstance(v, dict) else v) for k, v in L.items()}


def volume_rows(pg, tg, seasons, league):
    """Team-volume training rows: features from before each week (weeks 3-18)."""
    rows = []
    for S in seasons:
        for Wk in range(3, 19):
            _, team = features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
            y = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total", "T_tgt", "T_car", "T_att"]]
            z = y.merge(team, on="team", how="left").merge(team.add_prefix("o_"), left_on="opponent_team", right_on="o_team", how="left")
            z["season"] = S; z["week"] = Wk
            rows.append(z)
    return pd.concat(rows, ignore_index=True).dropna(subset=["spread", "total", "pg_T_tgt", "o_pg_A_tgt"])


VOL = {"T_tgt": ["pg_T_tgt", "o_pg_A_tgt"], "T_car": ["pg_T_car", "o_pg_A_car"], "T_att": ["pg_T_att", "o_pg_A_att"]}


def fit_volume(R):
    coef = {}
    for y, xs in VOL.items():
        A = np.c_[R[xs].values, R.spread.values, R.total.values, np.ones(len(R))]
        b, *_ = np.linalg.lstsq(A, R[y].values, rcond=None)
        coef[y] = b.tolist()
    return coef


def predict_volume(coef, z):
    out = {}
    for y, xs in VOL.items():
        A = np.c_[z[xs].values, z.spread.values, z.total.values, np.ones(len(z))]
        out[y] = np.clip(A @ np.array(coef[y]), 1.0, None)
    return out


def fit_nb_k(mu, y):
    """MLE of negative-binomial dispersion k (var = mu + mu^2/k)."""
    from scipy.special import gammaln
    from scipy.optimize import minimize_scalar
    mu = np.clip(mu, 1e-3, None)

    def nll(logk):
        k = np.exp(logk)
        return -np.mean(gammaln(y + k) - gammaln(k) - gammaln(y + 1) + k * np.log(k / (k + mu)) + y * np.log(mu / (k + mu)))
    r = minimize_scalar(nll, bounds=(-2, 6), method="bounded")
    return float(np.exp(r.x))


# ------------------------------------------------------------------ per-play distributions
def play_dists(data, seasons, pl_pos):
    cols = ["season_type", "play_type", "complete_pass", "receiver_player_id", "receiving_yards", "rusher_player_id", "rushing_yards", "passing_yards", "passer_player_id", "sack"]
    out = []
    for y in seasons:
        fetch(f"{data}/pbp_{y}.parquet", f"{BASE}/pbp/play_by_play_{y}.parquet")
        d = pd.read_parquet(f"{data}/pbp_{y}.parquet", columns=cols)
        out.append(d[d.season_type == "REG"])
    d = pd.concat(out, ignore_index=True)
    rec = d[(d.complete_pass == 1) & d.receiver_player_id.notna() & d.receiving_yards.notna()]
    rec = rec.assign(pos=rec.receiver_player_id.map(pl_pos))
    rush = d[d.rusher_player_id.notna() & d.rushing_yards.notna() & (d.play_type == "run")]
    rush = rush.assign(pos=rush.rusher_player_id.map(pl_pos))
    comp = d[(d.complete_pass == 1) & d.passing_yards.notna() & (d.sack != 1)]
    D = {}
    for pos in ["WR", "TE", "RB"]:
        D["rec_" + pos] = rec[rec.pos == pos].receiving_yards.values.astype(float)
    for pos in ["RB", "QB", "WR"]:
        D["rush_" + pos] = rush[rush.pos == pos].rushing_yards.values.astype(float)
    D["rush_TE"] = D["rush_WR"]
    D["rec_QB"] = D["rec_RB"]
    D["comp"] = comp.passing_yards.values.astype(float)
    return D


def _nb(rng, mu, k, n):
    mu = max(mu, 1e-6)
    lam = rng.gamma(k, mu / k, size=n)
    return rng.poisson(lam)


def _sum_draws(rng, counts, pool, scale):
    tot = int(counts.sum())
    if tot == 0:
        return np.zeros(len(counts))
    draws = pool[rng.integers(0, len(pool), size=tot)] * scale
    idx = np.repeat(np.arange(len(counts)), counts)
    return np.bincount(idx, weights=draws, minlength=len(counts))


TIERS = {"tgt": [0.0, 4.0, 7.0, 1e9], "car": [0.0, 8.0, 14.0, 1e9]}


def _k(K, key, mu):
    v = K[key]
    if isinstance(v, dict):
        return v["k"][int(np.searchsorted(v["edges"], mu, side="right"))]
    return v


def simulate(row, D, K, rng, n=4000, counts=False):
    """Return dict market -> samples for one player-game row. counts=True also returns the simulated targets, carries,
    pass attempts and completions (count markets; walk-forward tested in research/backtests/P3_count_markets.py)."""
    out = {}
    pos = row["position"]
    if row.get("mu_tgt", 0) > 0.05 and pos != "QB":
        t = _nb(rng, row["mu_tgt"], _k(K, "tgt", row["mu_tgt"]), n)
        rec = rng.binomial(t, np.clip(row["catch"], 0.05, 0.98))
        pool = D["rec_" + pos]
        yds = _sum_draws(rng, rec, pool, row["ypr_adj"] / pool.mean())
        out["rec"] = rec; out["recyd"] = yds
        if counts:
            out["tgt"] = t
    if row.get("mu_car", 0) > 0.05:
        c = _nb(rng, row["mu_car"], K["car_qb"] if pos == "QB" else _k(K, "car", row["mu_car"]), n)
        pool = D["rush_" + pos]
        out["rushyd"] = _sum_draws(rng, c, pool, row["ypc_adj"] / pool.mean())
        if counts:
            out["car"] = c
    if pos == "QB" and row.get("mu_att", 0) > 5:
        a = _nb(rng, row["mu_att"], K["att"], n)
        cm = rng.binomial(a, np.clip(row["comp"], 0.3, 0.85))
        pool = D["comp"]
        out["passyd"] = _sum_draws(rng, cm, pool, row["ypcomp_adj"] / pool.mean())
        if counts:
            out["att"] = a; out["comp"] = cm
    return out


def project(X, team, games, coef, league):
    """Attach projected volumes and opponent-adjusted efficiency to player feature rows for the given games (team, opp, spread, total)."""
    z = games.merge(team, on="team", how="left").merge(team.add_prefix("o_"), left_on="opponent_team", right_on="o_team", how="left")
    for c in ["pg_T_tgt", "pg_T_car", "pg_T_att"]:
        z[c] = z[c].fillna(league["team_" + c.split("_")[-1]] if c != "pg_T_att" else 34.0)
    for c in ["o_pg_A_tgt", "o_pg_A_car", "o_pg_A_att"]:
        z[c] = z[c].fillna(z[c].mean())
    v = predict_volume(coef, z)
    z["v_tgt"], z["v_car"], z["v_att"] = v["T_tgt"], v["T_car"], v["T_att"]
    for c in ["o_def_ypt", "o_def_ypc", "o_def_ypa"]:
        z[c] = z[c].fillna(1.0)
    Y = X.merge(z[["team", "opponent_team", "spread", "total", "v_tgt", "v_car", "v_att", "o_def_ypt", "o_def_ypc", "o_def_ypa"]], on="team", how="inner")
    Y["mu_tgt"] = Y.tgt_share * Y.v_tgt
    Y["mu_car"] = Y.car_share * Y.v_car
    Y["mu_att"] = np.where(Y.position == "QB", Y.v_att, 0.0)
    Y["ypr_adj"] = Y.ypr * Y.o_def_ypt
    Y["ypc_adj"] = Y.ypc * Y.o_def_ypc
    Y["ypcomp_adj"] = Y.ypcomp * Y.o_def_ypa
    return Y


def starters(pg, S, Wk):
    """Each team's most recent starting QB (most attempts in its latest game before the week)."""
    h = pg[(pg.season == S) & (pg.week < Wk) & (pg.position == "QB")]
    if h.empty:
        return set()
    lastwk = h.groupby("team").week.max()
    h = h[h.week == h.team.map(lastwk)]
    return set(h.sort_values("attempts").groupby("team").tail(1).player_id)


# ------------------------------------------------------------------ validation
def naive_lines(pg, S, Wk):
    """A stand-in for a book line: the player's average this season before the week (last season's if under 2 games), to .5."""
    cur = pg[(pg.season == S) & (pg.week < Wk)]
    prev = pg[pg.season == S - 1]
    cols = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}
    c = cur.groupby("player_id")[list(cols.values())].mean(); nc = cur.groupby("player_id").size()
    p = prev.groupby("player_id")[list(cols.values())].mean()
    out = {}
    for mk, col in cols.items():
        s = c[col].where(nc.reindex(c.index) >= 2)
        s = s.combine_first(p[col])
        out[mk] = (np.floor(s) + 0.5).to_dict()
    return out


def validate(pg, tg, g, D, seasons=(2022, 2023, 2024, 2025), nsim=3000, seed=7):
    rng = np.random.default_rng(seed)
    res = []
    for S in seasons:
        league = league_priors(pg, tg, list(range(S - 4, S)))
        R = volume_rows(pg, tg, list(range(S - 4, S)), league)
        coef = fit_volume(R)
        K = fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
        for Wk in range(3, 19):
            X, team = features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
            gw = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
            Y = project(X, team, gw, coef, league)
            act = pg[(pg.season == S) & (pg.week == Wk)][["player_id", "team", "targets", "receptions", "receiving_yards", "carries", "rushing_yards", "attempts", "passing_yards"]]
            Y = Y.merge(act, on=["player_id", "team"], how="inner", suffixes=("", "_act"))
            qbs = starters(pg, S, Wk)
            NL = naive_lines(pg, S, Wk)
            for r in Y.to_dict("records"):
                if r["position"] == "QB" and r["player_id"] not in qbs:
                    continue
                sims = simulate(r, D, K, rng, nsim)
                for mk, sm in sims.items():
                    a = {"rec": r["receptions_act"], "recyd": r["receiving_yards_act"], "rushyd": r["rushing_yards_act"], "passyd": r["passing_yards_act"]}[mk]
                    L = NL[mk].get(r["player_id"])
                    below = float((sm < a).mean()); at = float((sm == a).mean())
                    pit = below + rng.random() * at
                    medl = float(np.floor(np.median(sm)) + 0.5)
                    rowd = dict(season=S, week=Wk, pid=r["player_id"], name=r["player_display_name"], pos=r["position"], mk=mk, actual=float(a),
                                pit=pit, F_line=(float((sm <= L).mean()) if L is not None and not np.isnan(L) else None), F_med=float((sm <= medl).mean()),
                                mean=float(sm.mean()), med=float(np.median(sm)), q=np.quantile(sm, QS).tolist(), n_cur=r["n_cur"],
                                mu_tgt=r["mu_tgt"], mu_car=r["mu_car"], mu_att=r["mu_att"], line=L,
                                p_over_line=(float((sm > L).mean()) if L is not None and not np.isnan(L) else None),
                                p_over_med=float((sm > np.floor(np.median(sm)) + 0.5).mean()), med_line=float(np.floor(np.median(sm)) + 0.5))
                    if mk == "rec":
                        rowd["p_ge"] = [float((sm >= k).mean()) for k in range(1, 11)]
                    res.append(rowd)
        print(f"validated {S}", flush=True)
    return res


def fit_dispersion(pg, tg, seasons, league, coef):
    rows = []
    for S in seasons:
        for Wk in range(3, 19, 3):
            X, team = features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
            gw = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
            Y = project(X, team, gw, coef, league)
            act = pg[(pg.season == S) & (pg.week == Wk)][["player_id", "team", "targets", "carries", "attempts"]]
            rows.append(Y.merge(act, on=["player_id", "team"], suffixes=("", "_act")))
    R = pd.concat(rows, ignore_index=True)
    K = {}
    # dispersion by volume tier: a bell-cow back's carries vary far less (relative to the mean) than a committee back's
    for key, col, act, edges in [("tgt", "mu_tgt", "targets_act", TIERS["tgt"]), ("car", "mu_car", "carries_act", TIERS["car"])]:
        base = (R.position != "QB") & (R[col] > 0.5)
        overall = fit_nb_k(R[col][base].values, R[act][base].values)
        ks = []
        for lo, hi in zip(edges[:-1], edges[1:]):
            m = base & (R[col] >= lo) & (R[col] < hi)
            ks.append(fit_nb_k(R[col][m].values, R[act][m].values) if m.sum() >= 200 else overall)
        K[key] = dict(edges=[float(e) for e in edges[1:-1]], k=[float(x) for x in ks])
    m = (R.position == "QB") & (R.mu_car > 0.5) & (R.attempts_act >= 10)
    K["car_qb"] = fit_nb_k(R.mu_car[m].values, R.carries_act[m].values)
    m = (R.position == "QB") & (R.attempts_act >= 10)
    K["att"] = fit_nb_k(R.mu_att[m].values, R.attempts_act[m].values)
    return K


# ------------------------------------------------------------------ main
def pos_map(pl):
    return pl.dropna(subset=["gsis_id"]).drop_duplicates("gsis_id").set_index("gsis_id").position.replace({"FB": "RB"}).to_dict()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--season", type=int, default=2026); ap.add_argument("--week", type=int, default=4)
    ap.add_argument("--data", default="nfl_data"); ap.add_argument("--validate", action="store_true")
    ap.add_argument("--nsim", type=int, default=20000); ap.add_argument("--refresh", action="store_true")
    a = ap.parse_args()
    S, Wk = a.season, a.week
    last = 2025 if a.validate else S
    W, SN, g, pl = load(2016, last, a.data, refresh_current=(S if a.refresh and not a.validate else None))
    pg = player_games(W, SN)
    tg = team_games(pg, g)
    D = play_dists(a.data, range(2019, 2026), pos_map(pl))
    if a.validate:
        res = validate(pg, tg, g, D)
        pd.to_pickle(res, "yards_validation.pkl")
        print("saved", len(res), "rows")
        raise SystemExit
    league = league_priors(pg, tg, list(range(S - 4, S)))
    R = volume_rows(pg, tg, list(range(S - 4, S)), league)
    coef = fit_volume(R)
    K = fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
    X, team = features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
    gw = g[(g.season == S) & (g.week == Wk)]
    games = pd.concat([
        pd.DataFrame(dict(team=gw.home_team, opponent_team=gw.away_team, spread=gw.spread_line, total=gw.total_line, game_id=gw.game_id, gameday=gw.gameday, gametime=gw.gametime, home=1)),
        pd.DataFrame(dict(team=gw.away_team, opponent_team=gw.home_team, spread=-gw.spread_line, total=gw.total_line, game_id=gw.game_id, gameday=gw.gameday, gametime=gw.gametime, home=0))])
    Y = project(X, team, games[["team", "opponent_team", "spread", "total"]], coef, league)
    Y = Y[(Y.last_season == S) | (Y.n_cur == 0)]
    qbs = starters(pg, S, Wk)
    team_last = pg[(pg.season == S) & (pg.week < Wk)].groupby("team").week.max()
    rng = np.random.default_rng(11)
    rows = []
    for r in Y.to_dict("records"):
        if r["last_season"] != S:
            continue
        if r["position"] == "QB" and r["player_id"] not in qbs:
            continue
        keep_rec = r["position"] != "QB" and r["mu_tgt"] >= 2.0
        keep_rush = (r["position"] == "RB" and r["mu_car"] >= 4.0) or (r["position"] == "QB" and r["mu_car"] >= 2.0) or (r["position"] in ("WR", "TE") and r["mu_car"] >= 1.5)
        keep_pass = r["position"] == "QB"
        if not (keep_rec or keep_rush or keep_pass):
            continue
        sims = simulate(r, D, K, rng, a.nsim)
        base = dict(pid=r["player_id"], n=r["player_display_name"], t=r["team"], o=r["opponent_team"], pos=r["position"],
                    spread=float(r["spread"]), total=float(r["total"]), miss=bool(r["last_week"] < team_last.get(r["team"], r["last_week"])),
                    tgt=round(float(r["mu_tgt"]), 2), car=round(float(r["mu_car"]), 2), att=round(float(r["mu_att"]), 1),
                    tsh=round(float(r["tgt_share"]), 3), csh=round(float(r["car_share"]), 3))
        for mk, sm in sims.items():
            if mk in ("rec", "recyd") and not keep_rec:
                continue
            if mk == "rushyd" and not keep_rush:
                continue
            row = dict(base, mk=mk, mean=round(float(sm.mean()), 1), med=round(float(np.median(sm)), 1),
                       q=[round(float(x), 1) for x in np.quantile(sm, QS)])
            if mk == "rec":
                row["pge"] = [round(float((sm >= k).mean()), 4) for k in range(0, 16)]
            rows.append(row)
    info = dict(season=S, week=Wk, coef=coef, K=K, league={k: v for k, v in league.items()}, params=P, qs=QS, n_rows=len(rows))
    json.dump(dict(info=info, rows=rows), open(f"yards_board_{S}_w{Wk}.json", "w"))
    pd.DataFrame(rows).drop(columns=["q", "pge"], errors="ignore").to_csv(f"yards_board_{S}_w{Wk}.csv", index=False)
    print(json.dumps({k: v for k, v in info.items() if k != "league"}, indent=1)[:2000])
    print(pd.DataFrame(rows).groupby("mk").size())
