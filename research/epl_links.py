"""How Premier League props in one match move together, as a Gaussian link for the slip (Dec 27, 2026).

    python research/epl_links.py        # about 20 seconds; writes pickcheck/calibration/soccer_links.json

Same player: every player-game with 60+ minutes in the cached box scores (Highlightly). Each side of a pair is turned into a yes/no at the
line people play, each man's own rate (pulled toward his position's) is taken as his chance, and r is the link that makes the pairs seen
together most likely (bivariate normal). Teammates and opponents: goals and assists from FPL, every match."""
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar
from scipy.stats import multivariate_normal, norm

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from pickcheck.common import save_cal                                # noqa: E402
from pickcheck.soccer import players as PL, players_hl as H           # noqa: E402


def rate(df, y, k=6):
    g = df.groupby("id")[y]
    base = df.groupby("pos")[y].transform("mean")
    return ((g.transform("sum") - df[y] + k * base) / (g.transform("count") - 1 + k)).clip(.01, .97)     # leaves the game itself out


def link(pa, pb, a, b, bins=12):
    """r by maximum likelihood; chances are grouped so the bivariate normal is only worked out on a small grid."""
    q = pd.DataFrame(dict(pa=pa, pb=pb, a=a, b=b))
    q["i"], q["j"] = pd.qcut(q.pa, bins, labels=False, duplicates="drop"), pd.qcut(q.pb, bins, labels=False, duplicates="drop")
    g = q.groupby(["i", "j"]).agg(pa=("pa", "mean"), pb=("pb", "mean"), n=("a", "size"), n11=("a", lambda v: float((v * q.loc[v.index, "b"]).sum())), sa=("a", "sum"), sb=("b", "sum")).reset_index()

    def nll(r):
        t = 0.0
        for z in g.itertuples():
            p11 = multivariate_normal.cdf([norm.ppf(z.pa), norm.ppf(z.pb)], cov=[[1, r], [r, 1]])
            p = np.clip([p11, z.pa - p11, z.pb - p11, 1 - z.pa - z.pb + p11], 1e-6, 1)
            t -= z.n11 * np.log(p[0]) + (z.sa - z.n11) * np.log(p[1]) + (z.sb - z.n11) * np.log(p[2]) + (z.n - z.sa - z.sb + z.n11) * np.log(p[3])
        return t
    return round(float(minimize_scalar(nll, bounds=(-.6, .98), method="bounded", options=dict(xatol=.01)).x), 3), len(q)


G = H.player_games("Premier League")
G = G[(G.minutes >= 60) & (G.pos != "GK")].reset_index(drop=True)
EV = dict(goals=G.goals > 0, assists=G.assists > 0, ga=(G.goals + G.assists) > 0, sot=G.sot > 0, shots=G.shots > 1, card=G.cards > 0, tackles=G.tack > 1)
for k, v in EV.items():
    G["e_" + k] = v.astype(float); G["r_" + k] = rate(G, "e_" + k)
out = dict(same={}, team={}, opp={}, n={})
ks = list(EV)
SURE = {("ga", "goals"): .99, ("assists", "ga"): .99, ("goals", "sot"): .98}          # one is part of the other (a goal is a shot on target)
for x, a in enumerate(ks):
    for b in ks[x + 1:]:
        k = tuple(sorted((a, b)))
        if k in SURE:
            out["same"]["|".join(k)] = SURE[k]; continue
        r, n = link(G["r_" + k[0]], G["r_" + k[1]], G["e_" + k[0]], G["e_" + k[1]])
        out["same"]["|".join(k)] = r; out["n"]["same"] = n
F, _ = PL.player_games()
F = F[(F.minutes >= 60) & F.pos.isin(["MID", "FWD"])].reset_index(drop=True)
F["e_goals"], F["e_assists"] = (F.goals > 0).astype(float), (F.assists > 0).astype(float)
for k in ("goals", "assists"):
    F["r_" + k] = rate(F, "e_" + k, 10)
M = F[["fixture", "team", "id", "e_goals", "e_assists", "r_goals", "r_assists"]].merge(F[["fixture", "team", "id", "e_goals", "e_assists", "r_goals", "r_assists"]], on="fixture", suffixes=("", "2"))
for nm, q in (("team", M[(M.team == M.team2) & (M.id != M.id2)]), ("opp", M[M.team != M.team2])):
    for a, b in (("goals", "goals"), ("goals", "assists"), ("assists", "assists")):
        r, n = link(q["r_" + a], q[f"r_{b}2"], q["e_" + a], q[f"e_{b}2"])
        out[nm]["|".join(sorted((a, b)))] = r; out["n"][nm] = n
save_cal("soccer_links", out)
print(json.dumps(out, indent=1))
