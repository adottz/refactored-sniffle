"""Out-of-sample record of the NHL engine (params tuned on 2022-23 and 2023-24; tested on 2024-25, 2025-26 and 2026-27 so far).
python -m pickcheck.nhl.backtest"""
from __future__ import annotations

import json

import numpy as np
import pandas as pd

from ..common import CAL, band_table, platt_apply, save_cal
from . import data as D
from . import model as M
from . import players as NP

TP = json.loads((CAL / "nhl_team_params.json").read_text())
PP = json.loads((CAL / "nhl_player_params.json").read_text())
CALB = json.loads((CAL / "nhl_calibration.json").read_text())
LAB = lambda y: f"{y}-{str(y + 1)[2:]}"


def main():
    tg, sk, gg, _, _, _ = D.tables(pull=False)
    F = M.walk_team_features(tg, gg, TP)
    F = F[F.season >= 2024].dropna(subset=["home_win"])
    out = {}
    ph, pt, pl, po = [], [], [], []
    for r in F.itertuples():
        lh, la = M.lambdas(pd.Series(r._asdict()), TP)
        gp = M.game_probs(float(lh), float(la), TP)
        ph.append(gp["p_home"]); po.append(platt_apply(CALB["o55"], gp["over"][5.5])); pl.append(platt_apply(CALB["pl_home"], gp["p_home_m15"]))
    F = F.assign(ph=ph, po=np.asarray(po, float), pl=np.asarray(pl, float))
    seasons = f"{LAB(int(F.season.min()))} through {LAB(int(F.season.max()))}"
    y = F.home_win.values.astype(float)
    out["moneyline"] = dict(summary=f"Win chances on {seasons} ({len(F)} games, both teams counted; tuned on earlier seasons): Brier {np.mean((F.ph - y) ** 2):.3f} vs 0.250 coin flip.",
                            bands=band_table(np.r_[F.ph, 1 - F.ph], np.r_[y, 1 - y]))
    tot = F.gf_h + F.gf_a
    yo = (tot > 5.5).astype(float).values
    out["total"] = dict(summary=f"Over/under 5.5 on {seasons} ({len(F)} games): Brier {np.mean((F.po - yo) ** 2):.3f} vs {np.mean((0.5 - yo) ** 2):.3f} coin flip. Other lines use the same score model.",
                        bands=band_table(np.r_[F.po, 1 - F.po], np.r_[yo, 1 - yo]))
    reg = F.reg_h - F.reg_a
    ok = reg.notna()
    yl = (reg[ok] >= 2).astype(float).values
    out["puckline"] = dict(summary=f"Home -1.5 on {seasons} ({int(ok.sum())} games with regulation scores): Brier {np.mean((F.pl[ok] - yl) ** 2):.3f} vs {np.mean((yl.mean() - yl) ** 2):.3f} for a flat rate.",
                           bands=band_table(np.r_[F.pl[ok], 1 - F.pl[ok]], np.r_[yl, 1 - yl]))
    # players: fit on seasons before each test season
    feats = M.walk_team_features(tg, gg, TP)
    Fp, _ = NP.player_walk(sk, PP)
    rows = []
    for test in sorted(set(sk.season) & {2024, 2025, 2026}):
        pri = NP.priors(sk, [test - 3, test - 2, test - 1])
        G = NP.add_rates(Fp.copy(), PP, pri)
        G = NP.attach_opponent(G, feats)
        G = G[(G.n_prev >= 5) & G.toi_proj.notna() & G.opp_def.notna()]
        tr = G[(G.season < test) & (G.season >= test - 3)]; te = G[G.season == test]
        th_g = NP.fit_goal(tr); th_s, k_s = NP.fit_sog(tr)
        lam = NP.lam_goal(te, th_g).values; mu = NP.mu_sog(te, th_s).values
        rows.append(pd.DataFrame(dict(season=test, pg=platt_apply(CALB["goal"], 1 - np.exp(-lam)), s2=NP.nb_sf(2, mu, k_s), s3=NP.nb_sf(3, mu, k_s),
                                      goals=te.goals.values, shots=te.shots.values)))
        print("players", test, len(te), flush=True)
    R = pd.concat(rows)
    ps = f"{LAB(int(R.season.min()))} through {LAB(int(R.season.max()))}"
    yg = (R.goals > 0).astype(float).values
    out["goal"] = dict(summary=f"Anytime goal on {ps} ({len(R):,} skater-games, fit on earlier seasons): Brier {np.mean((R.pg - yg) ** 2):.4f} vs {np.mean((yg.mean() - yg) ** 2):.4f} for a flat rate.",
                       bands=band_table(R.pg.values, yg, edges=(0, .05, .1, .15, .2, .25, .3, .35, .4, .5, 1.0)))
    y2 = (R.shots >= 2).astype(float).values; y3 = (R.shots >= 3).astype(float).values
    p = np.r_[R.s2, 1 - R.s2, R.s3, 1 - R.s3]; yy = np.r_[y2, 1 - y2, y3, 1 - y3]
    out["sog"] = dict(summary=f"Shots on goal over/under 1.5 and 2.5 on {ps} ({len(R):,} skater-games, both sides counted): Brier {np.mean((p - yy) ** 2):.3f} vs 0.250 coin flip.",
                      bands=band_table(p, yy))
    for k, v in out.items():
        print(k, v["summary"])
        for b in v["bands"]:
            print("   ", b)
    save_cal("nhl_game", out)


if __name__ == "__main__":
    main()
