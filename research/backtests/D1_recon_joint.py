"""D1: the reconciliation signal from D1_reconcile.py, run through the house harness (one at a time, then joint drop-one
next to the live receiving features and Phase 3's QB-quality candidate).

Feature (pre-game, no fitted coefficients besides the harness's exponent b):
  f_recon = Q / S for every receiver row, where Q = the engine's projected mean passing yards for his team's starting QB
  and S = the sum of the engine's projected mean receiving yards over his team's projected receivers that game.
  The harness scales the receiver's distribution by f_recon^b; b = 0 keeps the engine, b > 0 pulls the receivers toward
  the QB's projection (partial reconciliation).
Point in time: Q and S come from the walk-forward file (each built from earlier games only). S sums the receivers in the
file for that game, i.e. players who took a snap; live, that is the set active at inactives (90 minutes before kickoff),
so it is knowable before kickoff, but late scratches would change it.
House rules: mu_tgt >= 3 rows, Brier at the stand-in line, fit 2022-23 -> test 2024-25 and the reverse; a pass needs the
same sign of b, a gain in both directions, 100+ active rows, and survival in the joint drop-one.
Run from the repo root: python -I research/backtests/D1_recon_joint.py   (writes research/backtests/D1_recon_joint.json)
"""
import json
import os
import pathlib
import sys

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "research" / "backtests"))
os.environ.setdefault("VP3_SCRATCH", "/tmp/claude-0/-home-user-refactored-sniffle/b090ccba-45e4-56bf-af9b-f61855fd1f0e/scratchpad/vp3")
import VP3_common as C  # noqa: E402  (research helper, read-only use)

OUT = pathlib.Path(__file__).with_suffix(".json")
DN = ROOT / "data" / "nfl"

R = C.base_frame()                                     # live features f_snap, f_vac (+ passing ones), team, q, line, actual
qbq = pd.DataFrame(pd.read_pickle(DN / "p3_qbq.pkl"))[["pid", "season", "week", "mk", "f_qbq"]]
R = R.merge(qbq, on=["pid", "season", "week", "mk"], how="left")
R["f_qbq"] = R.f_qbq.fillna(1.0)

# Q and S from the full walk-forward file (all receivers, not only the mu_tgt >= 3 rows the harness scores)
V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))[["season", "week", "pid", "pos", "mk", "mean", "mu_tgt"]]
W = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team"]) for y in range(2022, 2026)])
W = W[W.season_type == "REG"].drop_duplicates(["player_id", "season", "week"]).rename(columns={"player_id": "pid"})[["pid", "season", "week", "team"]]
SN = pd.concat([pd.read_parquet(DN / f"snap_counts_{y}.parquet", columns=["pfr_player_id", "season", "week", "team", "game_type"]) for y in range(2022, 2026)])
PL = pd.read_parquet(DN / "players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
SN = SN[SN.game_type == "REG"].merge(PL, left_on="pfr_player_id", right_on="pfr_id").rename(columns={"gsis_id": "pid", "team": "team_sn"})
SN = SN.drop_duplicates(["pid", "season", "week"])[["pid", "season", "week", "team_sn"]]
V = V.merge(W, on=["pid", "season", "week"], how="left").merge(SN, on=["pid", "season", "week"], how="left")
V["team"] = V.team.fillna(V.team_sn.replace({"LAR": "LA", "LVR": "LV", "JAC": "JAX", "WSH": "WAS"}))
Q = V[V.mk == "passyd"].groupby(["season", "week", "team"]).agg(Q=("mean", "first"), nq=("mean", "size")).reset_index()
Q = Q[Q.nq == 1]
S = V[(V.mk == "recyd") & (V.pos != "QB")].groupby(["season", "week", "team"])["mean"].sum().rename("S").reset_index()
QS_ = Q.merge(S, on=["season", "week", "team"])
QS_["f_recon"] = (QS_.Q / QS_.S).clip(0.5, 2.0)
R = R.merge(QS_[["season", "week", "team", "f_recon"]], on=["season", "week", "team"], how="left")
R["f_recon"] = R.f_recon.fillna(1.0)

res = {"n_team_games_with_Q_and_S": int(len(QS_)), "f_recon_quantiles": [round(float(v), 3) for v in np.quantile(QS_.f_recon, [0.05, 0.25, 0.5, 0.75, 0.95])]}
C.LIVE = {"recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"]}
for mk in ("recyd", "rec"):
    x = R[(R.mk == mk)].reset_index(drop=True)
    M = C.Market(x)
    one = {}
    for tr_s, te_s in C.SPLITS:
        tr = np.where(np.isin(M.season, tr_s))[0]; te = np.where(np.isin(M.season, te_s))[0]
        b = M.fit(tr, ["f_recon"])
        g = 1e4 * (M.brier(te, [], np.zeros(0)) - M.brier(te, ["f_recon"], b))
        one[f"test{te_s[0]}-{te_s[-1]}"] = dict(b=round(float(b[0]), 3), gain_x1e4=round(float(g), 2), n=int(len(te)),
                                                 active=int((x.f_recon.values[te] != 1.0).sum()))
    rep_a = C.strip(C.joint(M, mk, new=["f_recon"]))
    rep_b = C.strip(C.joint(M, mk, new=["f_qbq", "f_recon"]))
    res[mk] = dict(one_at_a_time=one, joint_with_live=rep_a, joint_with_live_and_qbq=rep_b,
                   passes_one=bool(all(v["gain_x1e4"] >= 0.5 for v in one.values()) and len({np.sign(v["b"]) for v in one.values()}) == 1),
                   passes_joint_live=C.passes(rep_a, "f_recon"), passes_joint_live_qbq=C.passes(rep_b, "f_recon"))
    print(mk, json.dumps(res[mk], indent=1), flush=True)
OUT.write_text(json.dumps(res, indent=1))
