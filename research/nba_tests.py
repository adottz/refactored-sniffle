"""Out-of-sample tests of NBA prop ideas found online. Rate ideas: negative binomial log-likelihood with actual minutes held
fixed (fit on season Y-1, scored on Y, for Y = 2024-25 and 2025-26). Minutes ideas: minutes error, same split.
python research/nba_tests.py"""
import numpy as np, pandas as pd, json, sys
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, analytics as A

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
for c in ["field_goals_attempted", "field_goals_made", "three_point_field_goals_attempted", "free_throws_attempted", "free_throws_made",
          "offensive_rebounds", "defensive_rebounds"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
F, _, _, _ = PR.build(d)

# ---- team-level walk-forward rates (per game), decayed, for offense ("own") and allowed ("opp")
def team_walk(tbx, cols, side):
    """side='own': what the team does; 'opp': what its opponents do against it. Returns per (game_id, team) pre-game values / league."""
    t = tbx.sort_values(["date", "game_id"])
    st, L, rows = {}, {c: [0.0, 0.0] for c in cols}, []
    for (gid, date), grp in t.groupby(["game_id", "date"], sort=False):
        for r in grp.itertuples():
            s = st.get(r.team)
            rec = dict(game_id=gid, team=r.team)
            for c in cols:
                lg = L[c][0] / L[c][1] if L[c][1] else np.nan
                rec[f"{side}_{c}"] = ((s[c][0] + 8 * lg) / (s[c][1] + 8)) / lg if s and L[c][1] else 1.0
            rows.append(rec)
        for r in grp.itertuples():
            src = r if side == "own" else grp[grp.team == r.opp].iloc[0] if (grp.team == r.opp).any() else None
            if src is None:
                continue
            s = st.setdefault(r.team, {c: [0.0, 0.0] for c in cols} | {"season": r.season})
            if s["season"] != r.season:
                for c in cols: s[c] = [s[c][0] * .5, s[c][1] * .5]
                s["season"] = r.season
            for c in cols:
                v = float(getattr(src, c) if side == "own" else src[c])
                s[c] = [s[c][0] * .95 + v, s[c][1] * .95 + 1]
                L[c] = [L[c][0] * .998 + v, L[c][1] * .998 + 1]
    return pd.DataFrame(rows)

tb = tb.copy()
for c in ["field_goals_attempted", "field_goals_made", "three_point_field_goals_attempted", "free_throws_attempted", "offensive_rebounds", "defensive_rebounds", "assists"]:
    tb[c] = pd.to_numeric(tb[c], errors="coerce").fillna(0.0)
tb["miss"] = tb.field_goals_attempted - tb.field_goals_made
tb["fgpct"] = tb.field_goals_made / tb.field_goals_attempted.clip(lower=1)
own = team_walk(tb, ["miss", "fgpct", "three_point_field_goals_attempted", "free_throws_attempted"], "own")
opp = team_walk(tb, ["miss", "fgpct", "three_point_field_goals_attempted", "free_throws_attempted", "assists"], "opp")
F = F.merge(own, on=["game_id", "team"], how="left").merge(opp, on=["game_id", "team"], how="left", suffixes=("", "_dup"))
# opponent's own misses (rebound chances on defense) = the opponent team's "own_miss"
F = F.merge(own.rename(columns={"team": "opp"}).add_prefix("o").rename(columns={"ogame_id": "game_id", "oopp": "opp"}), on=["game_id", "opp"], how="left")
# allowed by the opponent (what the player's opponent allows) = opp walk keyed on the opponent
F = F.merge(opp.rename(columns={"team": "opp"}).add_prefix("a").rename(columns={"agame_id": "game_id", "aopp": "opp"}), on=["game_id", "opp"], how="left")
F["reb_env"] = (F.own_miss + F.oown_miss) / 2
F["home_i"] = F.home.astype(float)
alt = {"DEN": 1, "UTAH": 1}
F["altitude"] = ((F.home == 0) & F.opp.map(alt).fillna(0).astype(bool)).astype(float)
# rest days and back-to-back from the team schedule
ts = tb.sort_values("date"); ts["rest"] = (ts.date - ts.groupby("team").date.shift()).dt.days
F = F.merge(ts[["game_id", "team", "rest"]], on=["game_id", "team"], how="left")
F["rest3"] = (F.rest >= 3).astype(float)
# hot hand: last-5 per-minute rate vs the engine's exponentially weighted rate
F = F.sort_values(["pid", "date"])
for k in ["pts", "reb", "ast", "fg3"]:
    r5 = F.groupby("pid")[k].transform(lambda s: s.shift().rolling(5, min_periods=5).sum()) / F.groupby("pid")["min"].transform(lambda s: s.shift().rolling(5, min_periods=5).sum())
    F["l5_" + k] = r5
F = F.fillna({c: 1.0 for c in F.columns if c.startswith(("own_", "opp_", "oown_", "aopp_"))})

def nb_ll(y, m, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))

def test(name, stat, feat):
    """feat(x) -> array multiplier base (factor^b fitted) ; returns gains x1e4 for the two test seasons."""
    gains = []
    for test_s in (2025, 2026):
        G = PR.rates(F.copy(), PR.priors(F, [test_s - 2, test_s - 1]))
        G = G[(G.n_prev >= 5) & (G.min_proj >= 15) & (G["min"] >= 10)]
        tr, te = G[G.season == test_s - 1], G[G.season == test_s]
        def fit(x, use):
            base = x["rate_" + stat] * x["min"] * x["f_" + stat]
            f = np.asarray(feat(x), float) if use else np.ones(len(x))
            f = np.where(np.isfinite(f) & (f > 0), f, 1.0)
            def nll(v):
                m = np.clip(base * f ** (v[0] if use else 0.0), 1e-3, None)
                return -np.mean(nb_ll(x[stat].values, m, np.exp(v[1])))
            return minimize(nll, [0.5, 1.0], method="Nelder-Mead", options=dict(maxiter=2000, xatol=1e-4, fatol=1e-9)).x
        v1, v0 = fit(tr, True), fit(tr, False)
        def score(x, v, use):
            base = x["rate_" + stat] * x["min"] * x["f_" + stat]
            f = np.asarray(feat(x), float) if use else np.ones(len(x)); f = np.where(np.isfinite(f) & (f > 0), f, 1.0)
            return np.mean(nb_ll(x[stat].values, np.clip(base * f ** (v[0] if use else 0), 1e-3, None), np.exp(v[1])))
        gains.append(round(1e4 * (score(te, v1, True) - score(te, v0, False)), 2))
    return dict(idea=name, stat=stat, gain_2025=gains[0], gain_2026=gains[1], strength=round(float(v1[0]), 3), passes=bool(min(gains) > 0))

tests = [
    ("Opponent 3PA allowed", "fg3", lambda x: x.aopp_three_point_field_goals_attempted),
    ("Opponent 3PA allowed", "pts", lambda x: x.aopp_three_point_field_goals_attempted),
    ("Opponent FTA allowed (fouling defense)", "pts", lambda x: x.aopp_free_throws_attempted),
    ("Rebound chances (both teams' misses)", "reb", lambda x: x.reb_env),
    ("Teammates' shooting (FG%) for assists", "ast", lambda x: x.own_fgpct),
    ("Opponent FG% allowed for assists", "ast", lambda x: x.aopp_fgpct),
    ("Opponent assists allowed", "ast", lambda x: x.aopp_assists),
    ("Hot hand: last-5 rate vs weighted rate", "pts", lambda x: x.l5_pts / x.rate_pts),
    ("Hot hand: last-5 rate vs weighted rate", "reb", lambda x: x.l5_reb / x.rate_reb),
    ("Hot hand: last-5 rate vs weighted rate", "ast", lambda x: x.l5_ast / x.rate_ast),
    ("Hot hand: last-5 rate vs weighted rate", "fg3", lambda x: x.l5_fg3 / x.rate_fg3),
    ("Altitude (road game at DEN/UTAH)", "pts", lambda x: np.exp(x.altitude)),
    ("Altitude (road game at DEN/UTAH)", "reb", lambda x: np.exp(x.altitude)),
    ("Home court per player", "pts", lambda x: np.exp(x.home_i)),
    ("3+ days rest", "pts", lambda x: np.exp(x.rest3)),
]
out = [test(*t) for t in tests]
# ---- minutes ideas: error of the minutes projection, fit on 2024-25, scored on 2025-26 and vice versa
Fm = F.copy()
Fm["res"] = Fm["min"] - Fm.min_proj
# games missed right before (team games since the player's last game)
team_games = tb.sort_values("date").groupby("team").cumcount()
tg_idx = tb.assign(k=team_games).set_index(["game_id", "team"]).k
Fm["tgi"] = Fm.set_index(["game_id", "team"]).index.map(tg_idx).values
Fm = Fm.sort_values(["pid", "date"])
Fm["missed"] = Fm.groupby("pid").tgi.diff() - 1
Fm["back1"] = ((Fm.missed >= 3) & (Fm.missed < 60)).astype(float)
Fm["back2"] = (Fm.groupby("pid").back1.shift().fillna(0) == 1).astype(float)
Fm["role_up"] = ((Fm.last_start == 1) & (Fm.groupby("pid").starter.transform(lambda s: s.shift().rolling(10, min_periods=3).mean()) < 0.5)).astype(float)
Fm["role_down"] = ((Fm.last_start == 0) & (Fm.groupby("pid").starter.transform(lambda s: s.shift().rolling(10, min_periods=3).mean()) > 0.5)).astype(float)
Fm = Fm[(Fm.n_prev >= 5) & (Fm.min_proj >= 10)]
def mtest(name, cols):
    gains = []
    for te_s, tr_s in ((2025, 2026), (2026, 2025)):
        tr, te = Fm[Fm.season == tr_s], Fm[Fm.season == te_s]
        A = np.c_[tr[cols].values, np.ones(len(tr))]; b, *_ = np.linalg.lstsq(A, tr.res.values, rcond=None)
        b0 = tr.res.mean()
        e1 = np.abs(te.res.values - np.c_[te[cols].values, np.ones(len(te))] @ b).mean(); e0 = np.abs(te.res.values - b0).mean()
        sel = te[cols].sum(1) > 0
        e1s = np.abs(te.res.values[sel] - (np.c_[te[cols].values, np.ones(len(te))] @ b)[sel]).mean(); e0s = np.abs(te.res.values[sel] - b0).mean()
        gains.append(dict(test=te_s, coef=np.round(b[:-1], 2).tolist(), mae_all=f"{e0:.3f}->{e1:.3f}", affected=int(sel.sum()), mae_affected=f"{e0s:.2f}->{e1s:.2f}", better=bool(e1s < e0s)))
    return dict(idea=name, detail=gains, passes=all(g["better"] for g in gains))
mout = [mtest("First and second game back from 3+ missed games", ["back1", "back2"]),
        mtest("Role change: started last game after mostly bench (or the reverse)", ["role_up", "role_down"]),
        mtest("3+ days rest", ["rest3"])]
# player-specific minutes spread vs one global spread (log-likelihood of actual minutes)
Fm = Fm.sort_values(["pid", "date"])
Fm["sd_p"] = Fm.groupby("pid").res.transform(lambda s: s.shift().rolling(15, min_periods=8).std())
x = Fm.dropna(subset=["sd_p"]); x = x[x.season == 2026]
g_sd = Fm[Fm.season == 2025].res.std(); sh = (x.sd_p * 15 + g_sd * 10) / 25
from scipy.stats import norm
ll_g = norm.logpdf(x.res, x.res.mean(), g_sd).mean(); ll_p = norm.logpdf(x.res, x.res.mean(), sh).mean()
mout.append(dict(idea="Player-specific minutes spread (shrunk)", detail=[dict(test=2026, loglik=f"{ll_g:.4f}->{ll_p:.4f}")], passes=bool(ll_p > ll_g)))
R = dict(rate_tests=out, minutes_tests=mout)
json.dump(R, open("research/nba_results.json", "w"), indent=1, default=str)
print(pd.DataFrame(out).to_string(index=False))
for m in mout: print(m["idea"], "PASS" if m["passes"] else "fail", m["detail"])
