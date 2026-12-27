"""Premier League player props: do shots, shots on target, keeper saves and tackles beat simple baselines? (Dec 27, 2026)

    python research/epl_props_tests.py

Shots and shots on target: the La Liga model's settings (fit on La Liga only; its last-step Platt correction left out, since it
squeezed the best shooters too low here: Brier the same, top 15% said .45 against .56 hit for 1+ on target, .51 without it), scored on every Premier League player-game
with a cached Highlightly box score, so nothing here was fit on the games it is scored on. Saves and tackles: FPL's gameweek
data (all matches); settings picked on the first half of the gameweeks, scored on the second half.
Baselines: the position's average at that line (from the scored games themselves, which favours the baseline) and his own hit
rate so far pulled toward that average by 5 games."""
import json
import pathlib
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from pickcheck.common import band_table, load_cal, save_cal      # noqa: E402
from pickcheck.soccer import players as PL, players_hl as H         # noqa: E402

out = {}


def score(name, p, y, pos, own_hits, own_n):
    flat = pd.Series(y).groupby(np.asarray(pos)).transform("mean").values
    own = (own_hits + 5 * flat) / (own_n + 5)
    b = lambda q: float(np.mean((q - y) ** 2))
    d = (own - y) ** 2 - (p - y) ** 2
    out[name] = dict(n=int(len(y)), rate=float(np.mean(y)), said=float(np.mean(p)), brier=b(p), brier_flat_pos=b(flat), brier_own_rate=b(own),
                     beats_baseline=bool(b(p) < min(b(flat), b(own))), z_vs_own=float(d.mean() / (d.std() / np.sqrt(len(d)))),
                     bands=band_table(p, y, edges=(0, .1, .2, .3, .4, .5, .6, .7, 1.0)))
    z = out[name]
    print(f"{name:12} n={z['n']} hit {z['rate']:.3f} said {z['said']:.3f} | Brier {z['brier']:.4f} vs position {z['brier_flat_pos']:.4f}, own rate {z['brier_own_rate']:.4f}"
          f" (z {z['z_vs_own']:+.1f}) {'PASS' if z['beats_baseline'] else 'fail'}")
    print("     ", " ".join(f"{q['pred']:.2f}->{q['hit']:.2f}({q['n']})" for q in z["bands"]))


# ---- shots and shots on target: La Liga settings, Premier League games
prm = load_cal("soccer_players_SP1")["params"]
G = H.attach_context(H.player_games("Premier League"), "E0")
R = H.build_rows(G)
print(f"Highlightly: {G.match.nunique()} matches, {len(R)} scored player-games, rounds {R.gw.min()}-{R.gw.max()}")
R = R[R.pos != "GK"].reset_index(drop=True)
hist = {}
for (gw, i) in zip(R.gw, R.id):
    hist[(gw, i)] = G[(G.id == i) & (G.gw < gw) & (G.minutes > 0)]
for mk, lines in (("sot", (.5, 1.5, 2.5)), ("shots", (.5, 1.5, 2.5, 3.5))):
    for ln in lines:
        p, _ = H.shot_prob(R, prm, mk, ln)
        y = (R[f"y_{mk}_n"].values > ln).astype(float)
        hh = np.array([(hist[k][mk] > ln).sum() for k in zip(R.gw, R.id)]); nn = np.array([len(hist[k]) for k in zip(R.gw, R.id)])
        score(f"{mk}_{ln}", np.asarray(p, float), y, R.pos.values, hh, nn)

# ---- saves and tackles from FPL
F, b = PL.player_games()
ex = []
for e in b["events"]:
    if e["finished"]:
        ex += [dict(id=x["id"], gw=e["id"], saves=x["stats"]["saves"], tackles=x["stats"]["tackles"]) for x in PL.live(e["id"], True)["elements"]]
F = PL.attach_context(F.merge(pd.DataFrame(ex), on=["id", "gw"]), b)
C = H.team_preds("E0")
sot = {(r.home, r.away): (r.sot_h, r.sot_a) for r in C.itertuples()}
F["opp_sot"] = [np.nan if k not in sot else sot[k][1 if h else 0] for k, h in zip(zip(F.fd_home, F.fd_away), F.home)]
F["opp_xg"] = [np.nan] * len(F)
m = F.drop_duplicates(["fixture", "team"])[["fixture", "team", "team_mkt_xg"]]
o = {(a, t): x for a, t, x in m.itertuples(index=False)}
F["opp_xg"] = [o.get((a, t), np.nan) for a, t in zip(F.fixture, F.opp)]
tk = F.groupby(["fixture", "team"]).tackles.sum()
F["team_tk"] = [tk.get((a, t)) for a, t in zip(F.fixture, F.team)]
gws = sorted(F.gw.unique()); half = gws[len(gws) // 2]
from scipy.optimize import minimize                                 # noqa: E402

# keeper saves: NB(mean = a * expected shots on target against ^ b), 60+ minute keepers
K = F[(F.pos == "GK") & (F.minutes >= 60) & F.opp_sot.notna()].copy()
tr, te = K[K.gw < half], K[K.gw >= half]


def nll(v, X):
    mu = np.exp(v[0]) * X.opp_sot.values ** v[1]
    return -np.mean(H.nb_logpmf(X.saves.values, mu, np.exp(v[2])))


v = minimize(nll, [0., .5, 2.], args=(tr,), method="Nelder-Mead").x
print("saves fit (first half): scale %.2f, power %.2f, r %.1f" % (np.exp(v[0]), v[1], np.exp(v[2])))
for ln in (1.5, 2.5, 3.5, 4.5):
    p = H.nb_sf(int(ln) + 1, np.exp(v[0]) * te.opp_sot.values ** v[1], np.exp(v[2]))
    y = (te.saves.values > ln).astype(float)
    h_ = [K[(K.id == i) & (K.gw < g)] for i, g in zip(te.id, te.gw)]
    score(f"saves_{ln}", p, y, te.pos.values, np.array([(q.saves > ln).sum() for q in h_]), np.array([len(q) for q in h_]))
out["saves_fit"] = [float(x) for x in minimize(nll, v, args=(K,), method="Nelder-Mead").x]

# tackles: rate per 90 pulled toward his position by K minutes, x expected minutes, x opponent context^beta
rows = []
for g in gws[3:]:
    S = PL.state(F, g)
    h = F[(F.gw < g) & (F.minutes > 0)]
    a = h.groupby("id").agg(tk=("tackles", "sum"), mn=("minutes", "sum"), n=("minutes", "size"), **{f"h{int(l * 10)}": ("tackles", (lambda z, l=l: (z > l).sum())) for l in (.5, 1.5, 2.5)})
    pr = h.groupby("pos").apply(lambda z: z.tackles.sum() / z.minutes.sum(), include_groups=False)
    opp = h.drop_duplicates(["fixture", "team"]).groupby("opp").team_tk.mean(); lg = opp.mean()      # tackles made against each opponent
    cur = F[(F.gw == g) & (F.minutes > 0) & (F.pos != "GK") & F.id.isin(a.index)]
    X = cur[["id", "gw", "pos", "tackles", "opp"]].reset_index(drop=True).join(a.loc[cur.id.values].reset_index(drop=True)).join(S.loc[cur.id.values, ["p_start", "m_start", "m_sub"]].reset_index(drop=True))
    X["prior"] = X.pos.map(pr); X["ctx"] = X.opp.map(opp).fillna(lg) / lg
    rows.append(X)
T = pd.concat(rows, ignore_index=True)
tr, te = T[T.gw < half].reset_index(drop=True), T[T.gw >= half].reset_index(drop=True)


def tack(v, X, ln=None):
    rate = (X.tk + np.exp(v[0]) * X.prior) / (X.mn + np.exp(v[0])) * np.exp(v[2]) * X.ctx ** v[3]
    P = [(X.p_start.values, (rate * X.m_start).values), (1 - X.p_start.values, (rate * X.m_sub).values)]
    if ln is None:
        return -np.mean(np.log(sum(w * np.exp(H.nb_logpmf(X.tackles.values, mu, np.exp(v[1]))) for w, mu in P)))
    return sum(w * H.nb_sf(int(ln) + 1, mu, np.exp(v[1])) for w, mu in P)


v = minimize(tack, [6., 1.5, 0., .5], args=(tr,), method="Nelder-Mead", options=dict(maxiter=600)).x
print("tackles fit (first half): K %.0f minutes, r %.1f, scale %.2f, opponent power %.2f" % (np.exp(v[0]), np.exp(v[1]), np.exp(v[2]), v[3]))
for ln in (.5, 1.5, 2.5):
    score(f"tackles_{ln}", np.asarray(tack(v, te, ln), float), (te.tackles.values > ln).astype(float), te.pos.values, te[f"h{int(ln * 10)}"].values, te.n.values)
out["tackles_fit"] = [float(x) for x in minimize(tack, v, args=(T,), method="Nelder-Mead", options=dict(maxiter=600)).x]
out["_note"] = "shots/sot: La Liga settings, no Premier League fitting; saves/tackles: fit on gameweeks before %d, scored after; live fits use every gameweek" % half
out["rounds"] = [int(R.gw.min()), int(R.gw.max())]
save_cal("soccer_epl_props", out)
json.dump(out, open(pathlib.Path(__file__).parent / "epl_props_results.json", "w"), indent=1)
