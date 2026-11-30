"""D2: how often does the house one-at-a-time pass rule accept a feature that is pure noise?

The house test (research/nfl_tests.py / nfl_tests2.run): a pre-game factor f scales the engine's walk-forward quantiles
by f**b; b is fit on 2022-23 (Brier at the stand-in line, grid -1.5..1.5 step 0.1 then bounded refine) and scored on
2024-25, then the reverse. PASS = both gains >= 0.5 (x10^4 Brier), same sign of b, |b| > 0.002 (+ 100+ active rows).

Here f is random noise with NO relation to the outcome, built at the levels real features live at:
  A  sparse player-game flag (10% of rows get f = e), like an injury or role tag
  B  dense player-game factor, f = exp(N(0, 0.10)), like a trend ratio
  C  game-level flag (10% of team-weeks; every player on that team-week shares it), like weather / opponent / referee
  D  team-season factor exp(N(0, 0.15)) shared by every player-game of that team-season, like a team's play-action rate
  E  team factor exp(N(0, 0.15)) fixed across all four seasons (persistent team trait)
For each type and market, N noise draws; the share that PASS is the false-pass rate (alpha) of the rule.
Run twice: with the house baseline (unscaled engine) and with a "calibrated baseline" (one global multiplicative scale
fit on the training seasons and applied to both the base and the feature model), to separate noise that passes by
absorbing the engine's overall level bias from noise that passes by pure chance.
The null distribution of min(gain_a, gain_b) per market (house baseline, five types pooled) is saved, and every
historical stage-1 pass in research/nfl_results_*.json is graded against it (D_multiple_testing_bh.py adds BH).
Then: the historical tests in research/nfl_results_*.json are counted, and the expected number of false passes
alpha x tests is compared with the passes observed (a rough false-discovery estimate).
Output: research/backtests/D_multiple_testing.json
Run: python -I research/backtests/D_multiple_testing.py   (~10-20 min)
"""
import glob
import json
import pathlib
import time

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar

ROOT = pathlib.Path(__file__).resolve().parents[2]
DN = ROOT / "data" / "nfl"
OUT = pathlib.Path(__file__).with_suffix(".json")
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80,
               0.85, 0.90, 0.95, 0.975])
SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))
NDRAW = {"A": 200, "B": 200, "C": 200, "D": 200, "E": 200}

R = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) |
      ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) |
      (R.mk == "passyd")].copy()
W = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "team",
                                                                                "season_type"]) for y in range(2022, 2026)])
W = W[W.season_type == "REG"].drop_duplicates(["player_id", "season", "week"])
R = R.merge(W.rename(columns={"player_id": "pid"})[["pid", "season", "week", "team"]], on=["pid", "season", "week"],
            how="left")
R["team"] = R.team.fillna("UNK")


def p_over_vec(Q, L, s):
    """Vectorized house p_over: 1 - interp(L, q*s, QS, left=0, right=1) row by row."""
    t = L / s
    idx = (Q <= t[:, None]).sum(1)
    F = np.empty(len(t))
    lo = idx == 0
    hi = idx == Q.shape[1]
    mid = ~(lo | hi)
    i = idx[mid]
    r = np.nonzero(mid)[0]
    ql, qu = Q[r, i - 1], Q[r, i]
    F[mid] = QS[i - 1] + (t[mid] - ql) / (qu - ql) * (QS[i] - QS[i - 1])
    F[lo], F[hi] = 0.0, 1.0
    return 1 - F


MK = {}
for mk in ("recyd", "rec", "rushyd", "passyd"):
    x = R[R.mk == mk].reset_index(drop=True)
    MK[mk] = dict(x=x, Q=np.vstack(x.q.values), L=x.line.values.astype(float),
                  y=(x.actual > x.line).values.astype(float), season=x.season.values,
                  tw=(x.team + "_" + x.season.astype(str) + "_" + x.week.astype(str)).values,
                  ts=(x.team + "_" + x.season.astype(str)).values, t=x.team.values)


def fit_global_scale(Q, L, y):
    """Variant baseline: one multiplicative scale on every row, fit on the training seasons (a level recalibration)."""
    def loss(s):
        return np.mean((p_over_vec(Q, L, np.full(len(L), s)) - y) ** 2)
    rf = minimize_scalar(loss, bounds=(0.8, 1.25), method="bounded", options=dict(xatol=1e-4))
    return float(rf.x)


def house_test(d, f, calib=False):
    gains, bs = [], []
    for tr_s, te_s in SPLITS:
        mtr, mte = np.isin(d["season"], tr_s), np.isin(d["season"], te_s)
        Qtr, Ltr, Ftr, ytr = d["Q"][mtr], d["L"][mtr], f[mtr], d["y"][mtr]
        s0 = fit_global_scale(Qtr, Ltr, ytr) if calib else 1.0

        def loss(b):
            return np.mean((p_over_vec(Qtr, Ltr, s0 * Ftr ** b) - ytr) ** 2)
        best = min(((b, loss(b)) for b in np.linspace(-1.5, 1.5, 31)), key=lambda z: z[1])
        rf = minimize_scalar(loss, bounds=(best[0] - 0.12, best[0] + 0.12), method="bounded", options=dict(xatol=1e-3))
        if rf.fun < best[1]:
            best = (float(rf.x), float(rf.fun))
        Qte, Lte, Fte, yte = d["Q"][mte], d["L"][mte], f[mte], d["y"][mte]
        p0 = p_over_vec(Qte, Lte, np.full(len(Lte), s0))
        p1 = p_over_vec(Qte, Lte, s0 * Fte ** best[0])
        gains.append(1e4 * (np.mean((p0 - yte) ** 2) - np.mean((p1 - yte) ** 2)))
        bs.append(best[0])
    n_active = int((f != 1).sum())
    passes = bool(min(gains) >= 0.5 and np.sign(bs[0]) == np.sign(bs[1]) and abs(bs[0]) > 0.002 and n_active >= 100)
    return gains, bs, passes


def noise(kind, d, rng):
    n = len(d["L"])
    if kind == "A":
        return np.where(rng.random(n) < 0.10, np.e, 1.0)
    if kind == "B":
        return np.exp(rng.normal(0, 0.10, n))
    if kind == "C":
        u, inv = np.unique(d["tw"], return_inverse=True)
        return np.where(rng.random(len(u)) < 0.10, np.e, 1.0)[inv]
    if kind == "D":
        u, inv = np.unique(d["ts"], return_inverse=True)
        return np.exp(rng.normal(0, 0.15, len(u)))[inv]
    if kind == "E":
        u, inv = np.unique(d["t"], return_inverse=True)
        return np.exp(rng.normal(0, 0.15, len(u)))[inv]


res = {"ndraw": NDRAW, "by_type_market": {}, "by_type_market_calibrated_baseline": {}}
NULL_MIN = {mk: [] for mk in MK}
t0 = time.time()
for calib in (False, True):
  rng = np.random.default_rng(2026)
  key = "by_type_market_calibrated_baseline" if calib else "by_type_market"
  for kind in "ABCDE":
    for mk, d in MK.items():
        passes, g_both_pos, gains_all = 0, 0, []
        for _ in range(NDRAW[kind]):
            g, b, p = house_test(d, noise(kind, d, rng), calib=calib)
            passes += p
            g_both_pos += (min(g) > 0)
            gains_all.append(g)
        ga = np.array(gains_all)
        if not calib:
            NULL_MIN[mk] += list(ga.min(1))
        res[key][f"{kind}_{mk}"] = dict(
            n=int(len(d["L"])), draws=NDRAW[kind], false_pass_rate=round(passes / NDRAW[kind], 4),
            both_gains_positive_rate=round(g_both_pos / NDRAW[kind], 4),
            mean_gain=round(float(ga.mean()), 2), p95_min_gain=round(float(np.percentile(ga.min(1), 95)), 2),
            max_min_gain=round(float(ga.min(1).max()), 2))
        print(calib, kind, mk, res[key][f"{kind}_{mk}"], round(time.time() - t0), "s", flush=True)
for kind in "ABCDE":
    v = [res["by_type_market"][f"{kind}_{mk}"]["false_pass_rate"] for mk in MK]
    res[f"false_pass_rate_{kind}_avg"] = round(float(np.mean(v)), 4)
    v = [res["by_type_market_calibrated_baseline"][f"{kind}_{mk}"]["false_pass_rate"] for mk in MK]
    res[f"false_pass_rate_{kind}_avg_calibrated_baseline"] = round(float(np.mean(v)), 4)
# null distribution of min(gain_a, gain_b) per market, pooled over the five noise types (house baseline)
res["null_min_gain_quantiles"] = {mk: dict(p90=round(float(np.percentile(v, 90)), 2), p95=round(float(np.percentile(v, 95)), 2),
                                           p99=round(float(np.percentile(v, 99)), 2), n=len(v)) for mk, v in NULL_MIN.items()}

# ------------------------------------------------------------------ historical tests and passes
hist = {}
for f in sorted(glob.glob(str(ROOT / "research" / "nfl_results_*.json"))):
    d = json.loads(pathlib.Path(f).read_text())

    def walk(x):
        if isinstance(x, list):
            for i in x:
                yield from walk(i)
        elif isinstance(x, dict):
            if "passes" in x:
                yield x
            else:
                for v in x.values():
                    yield from walk(v)
    rows = list(walk(d))
    if rows:
        hist[pathlib.Path(f).name] = dict(tests=len(rows), passes=int(sum(bool(r.get("passes")) for r in rows)),
                                          pass_rows=[dict(idea=r.get("idea"), market=r.get("market"), gain_a=r.get("gain_a"),
                                                          gain_b=r.get("gain_b")) for r in rows if r.get("passes")])
T = sum(v["tests"] for v in hist.values())
P = sum(v["passes"] for v in hist.values())
res["historical"] = dict(files=hist, total_tests=T, total_stage1_passes=P)
lo = min(res[f"false_pass_rate_{k}_avg"] for k in "ABCDE")
hi = max(res[f"false_pass_rate_{k}_avg"] for k in "ABCDE")
res["expected_false_stage1_passes_range"] = [round(lo * T, 1), round(hi * T, 1)]
res["implied_false_discovery_share_range"] = [round(lo * T / P, 3), round(hi * T / P, 3)] if P else None
# grade each historical stage-1 pass against the null distribution of min(gain) for its market
graded = []
for fn, v in hist.items():
    for r in v["pass_rows"]:
        mk = r["market"]
        if mk not in res["null_min_gain_quantiles"] or r["gain_a"] is None:
            continue
        mg = min(r["gain_a"], r["gain_b"])
        nq = res["null_min_gain_quantiles"][mk]
        graded.append(dict(file=fn, idea=r["idea"], market=mk, min_gain=mg,
                           null_tail_share=round(float(np.mean(np.array(NULL_MIN[mk]) >= mg)), 4),
                           grade=("above null p99" if mg > nq["p99"] else "above null p95" if mg > nq["p95"] else
                                  "within null 95%")))
res["historical_passes_vs_null"] = graded
res["historical_passes_vs_null_counts"] = pd.Series([g_["grade"] for g_ in graded]).value_counts().to_dict()
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps({k: v for k, v in res.items() if k not in ("by_type_market", "historical")}, indent=1))
