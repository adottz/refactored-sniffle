"""E2 (Q11): what does acting on the Friday injury report cost, against waiting for inactives, for TEAMMATES' props?

The live vacated-volume feature (pickcheck/nfl/extra.py) counts regulars listed Out or Doubtful on the final report.
The research that fitted it (research/nfl_tests.py) counted regulars who actually did not play, which is only known at
inactives (~90 minutes before kickoff). The gap between the two is the Questionable regular who sits (about 1 in 3).

Three information sets, same production strengths (calibration/nfl_extra.json: rec yds f_vac^0.43, receptions
f_vac^0.271, RB rush yds f_vac_car^0.28), scored on the production engine's walk-forward predictions 2022-2025
(data/nfl/yards_validation.pkl) at the stand-in line (Brier x10^4) and with CRPS over the 21 quantiles:
  base      no vacated-volume adjustment
  friday    regulars listed Out/Doubtful                                      (what the live code does)
  weighted  friday + each Questionable regular's share x P(he sits), P from EARLIER seasons only, by his last practice
            status (DNP / Limited / Full / none)                              (a Friday-time refinement)
  at_inactives  friday + the share of Questionable regulars who did not play   (known ~90 min before kickoff)
  hindsight     every regular (12%+ target share or 20%+ carry share, 2+ games) who did not play, the definition the
                feature was fitted with (also counts players gone for other reasons, e.g. trades), for reference
"Played" = appears in that week's player stats for the team (the definition the feature was fitted with).
Reported on every row and on the rows where at least one regular teammate was Questionable (where Friday and
inactives differ). Also: how many probability points the Friday price is off when the Questionable regular sits.

python -I research/backtests/E2_news_timing.py   (run from the repo root; writes E2_news_timing.json next to this file)
"""
from __future__ import annotations

import json
import os

import numpy as np
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "data", "nfl")
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80,
               0.85, 0.90, 0.95, 0.975])
B = {"recyd": ("tgt", 0.43), "rec": ("tgt", 0.271), "rushyd": ("car", 0.28)}
YEARS = range(2021, 2026)


def load_stats():
    out = []
    for y in YEARS:
        s = pd.read_parquet(os.path.join(D, f"stats_player_week_{y}.parquet"),
                            columns=["player_id", "season", "week", "season_type", "team", "targets", "carries"])
        out.append(s[s.season_type == "REG"].drop(columns="season_type"))
    s = pd.concat(out, ignore_index=True)
    for c in ("targets", "carries"):
        s[c] = s[c].fillna(0)
        s[c[:3] + "_sh"] = s[c] / s.groupby(["season", "week", "team"])[c].transform("sum").replace(0, np.nan)
    s["tgt_sh"] = s["tar_sh"]
    return s


def load_inj():
    out = []
    for y in YEARS:
        i = pd.read_parquet(os.path.join(D, f"injuries_{y}.parquet"),
                            columns=["season", "game_type", "team", "week", "gsis_id", "report_status", "practice_status"])
        out.append(i[i.game_type == "REG"].drop(columns="game_type"))
    i = pd.concat(out, ignore_index=True).drop_duplicates(["season", "week", "team", "gsis_id"])
    i["practice"] = i.practice_status.fillna("none").str.strip().replace(
        {"": "none", "Did Not Participate In Practice": "DNP", "Limited Participation in Practice": "Limited",
         "Full Participation in Practice": "Full"})
    return i.rename(columns={"gsis_id": "player_id"})


def regulars(stats):
    """Per team-season-week: regular receivers / backs as of that week (earlier weeks only) and whether each played."""
    rows = []
    for (s, t), grp in stats.groupby(["season", "team"]):
        weeks = sorted(grp.week.unique())
        for w in weeks[1:]:
            before = grp[grp.week < w]
            played = set(grp[grp.week == w].player_id)
            cnt = before.groupby("player_id").size()
            for kind, col, thr in (("tgt", "tgt_sh", 0.12), ("car", "car_sh", 0.20)):
                sh = before.groupby("player_id")[col].mean()
                for p in sh[(sh >= thr) & (cnt.reindex(sh.index) >= 2)].index:
                    rows.append((s, t, w, kind, p, float(sh[p]), p in played))
    return pd.DataFrame(rows, columns=["season", "team", "week", "kind", "reg_id", "share", "played"])


def p_over(q, L, f):
    return 1 - np.interp(L, np.asarray(q) * f, QS, left=0.0, right=1.0)


def crps(q, y, f):
    qq = np.asarray(q) * f
    return float(np.mean([max(a * (y - x), (a - 1) * (y - x)) for a, x in zip(QS, qq)]))


def main():
    stats = load_stats()
    inj = load_inj()
    reg = regulars(stats).merge(inj, left_on=["season", "week", "team", "reg_id"],
                                right_on=["season", "week", "team", "player_id"], how="left").drop(columns="player_id")
    reg["status"] = reg.report_status.fillna("none")
    reg["practice"] = reg.practice.fillna("none")

    # walk-forward P(sits | Questionable, last practice status), from earlier seasons only (2021 is history only)
    q = reg[reg.status == "Questionable"]
    p_sit = {}
    for s in range(2022, 2026):
        h = q[q.season < s]
        tab = (1 - h.groupby("practice").played.mean()).to_dict()
        tab["_all"] = float(1 - h.played.mean())
        p_sit[s] = tab
    reg["p_sit"] = [p_sit.get(s, {}).get(pr, p_sit.get(s, {}).get("_all", np.nan)) if st == "Questionable" else np.nan
                    for s, st, pr in zip(reg.season, reg.status, reg.practice)]

    v = pd.DataFrame(pd.read_pickle(os.path.join(D, "yards_validation.pkl")))
    v = v[v.mk.isin(B.keys())][["season", "week", "pid", "pos", "mk", "actual", "q", "line"]]
    v = v[~((v.mk == "rushyd") & (v.pos != "RB"))]
    team = stats[["player_id", "season", "week", "team"]].rename(columns={"player_id": "pid"})
    v = v.merge(team, on=["pid", "season", "week"], how="inner")

    res = {"p_sit_questionable_walkforward": {str(k): {a: round(b, 3) for a, b in t.items()} for k, t in p_sit.items()}}
    for mk, (kind, b) in B.items():
        x = v[(v.mk == mk) & v.line.notna()]
        r = reg[reg.kind == kind]
        m = x.merge(r, on=["season", "week", "team"], how="left")
        m = m[m.reg_id != m.pid]
        g = m.groupby(["pid", "season", "week"])
        agg = pd.DataFrame({
            "inactive": g.apply(lambda d: d.share[~d.played.astype(bool)].sum()),
            "friday": g.apply(lambda d: d.share[d.status.isin(["Out", "Doubtful"])].sum()),
            "q_extra": g.apply(lambda d: (d.share * d.p_sit)[d.status == "Questionable"].sum()),
            "q_sat_share": g.apply(lambda d: d.share[(d.status == "Questionable") & ~d.played.astype(bool)].sum()),
            "has_q": g.apply(lambda d: bool((d.status == "Questionable").any())),
            "q_sat": g.apply(lambda d: bool(((d.status == "Questionable") & ~d.played.astype(bool)).any())),
        }).reset_index()
        x = x.merge(agg, on=["pid", "season", "week"], how="left").fillna({"inactive": 0, "friday": 0, "q_extra": 0,
                                                                          "has_q": False, "q_sat": False})
        x["has_q"] = x.has_q.astype(bool)
        x["q_sat"] = x.q_sat.astype(bool)
        x["weighted"] = x.friday + x.q_extra
        x["at_inactives"] = x.friday + x.q_sat_share.fillna(0)
        x["hindsight"] = x.inactive
        y = (x.actual > x.line).values.astype(float)
        P = {}
        for name in ("base", "friday", "weighted", "at_inactives", "hindsight"):
            f = np.ones(len(x)) if name == "base" else (1 + x[name].values) ** b
            P[name] = np.array([p_over(qq, L, ff) for qq, L, ff in zip(x.q, x.line, f)])
            x["crps_" + name] = [crps(qq, a, ff) for qq, a, ff in zip(x.q, x.actual, f)]
        out = {"n": int(len(x)), "n_with_questionable_regular": int(x.has_q.sum()),
               "n_questionable_regular_sat": int(x.q_sat.sum())}
        for subset, mask in (("all", np.ones(len(x), bool)), ("questionable_teammate", x.has_q.values),
                             ("questionable_teammate_sat", x.q_sat.values)):
            row = {"n": int(mask.sum())}
            for era, em in (("2022-23", x.season.isin([2022, 2023]).values), ("2024-25", x.season.isin([2024, 2025]).values)):
                mm = mask & em
                if mm.sum() < 30:
                    continue
                base_b = np.mean((P["base"][mm] - y[mm]) ** 2)
                row[era] = {name: {"brier_gain_vs_base_x1e4": round(1e4 * (base_b - np.mean((P[name][mm] - y[mm]) ** 2)), 2),
                                   "crps_gain_vs_base_x100": round(1e2 * (x["crps_base"].values[mm].mean()
                                                                          - x["crps_" + name].values[mm].mean()), 2)}
                            for name in ("friday", "weighted", "at_inactives", "hindsight")}
            if mask.sum():
                row["mean_abs_pts_friday_vs_at_inactives"] = round(100 * float(np.mean(np.abs(P["friday"][mask] - P["at_inactives"][mask]))), 2)
                row["mean_abs_pts_weighted_vs_at_inactives"] = round(100 * float(np.mean(np.abs(P["weighted"][mask] - P["at_inactives"][mask]))), 2)
            out[subset] = row
        res[mk] = out
    path = os.path.join(ROOT, "research", "backtests", "E2_news_timing.json")
    json.dump(res, open(path, "w"), indent=1)
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
