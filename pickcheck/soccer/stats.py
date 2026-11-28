"""Soccer stat markets: corners, cards, shots, shots on target (match totals, team totals, handicaps).

Per league, before every matchday, from earlier matches only:
  count(home) ~ exp(mu + home + for[home] + against[away]),  count(away) ~ exp(mu + for[away] + against[home])
fit by weighted Poisson regression on the stat's own counts (the goals engine: recent matches weighted most, every team
pulled toward average). Counts are negative binomial: corners, cards and shots vary more than a Poisson count would,
and the dispersion is fit on past seasons. Cards (yellow + red, each counts 1) get a referee factor where football-data
names the referee (English and Scottish leagues), kept only if it helps out of sample.
python -m pickcheck.soccer.stats   -> walk-forward backtest 2023-24..2026-27, saves calibration/soccer_stats.json
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
from scipy.stats import nbinom

from ..common import Check, Verdict, band_table, load_cal, path, save_cal
from . import data as D
from . import model as SM

STATS = {"corners": ("HC", "AC"), "cards": ("HK", "AK"), "shots": ("HS", "AS"), "sot": ("HST", "AST")}
LABEL = {"corners": "corners", "cards": "cards", "shots": "shots", "sot": "shots on target"}
LINES = {"corners": [7.5, 8.5, 9.5, 10.5, 11.5, 12.5], "cards": [2.5, 3.5, 4.5, 5.5, 6.5], "shots": [20.5, 22.5, 24.5, 26.5, 28.5],
         "sot": [6.5, 7.5, 8.5, 9.5, 10.5]}
TEAM_LINES = {"corners": [3.5, 4.5, 5.5, 6.5], "cards": [1.5, 2.5], "shots": [9.5, 11.5, 13.5], "sot": [3.5, 4.5, 5.5]}
P = dict(xi=0.004, lam=4.0, k_ref=15.0, ref_decay=0.97)


def prep(df):
    df = df.copy()
    for c in ["HC", "AC", "HS", "AS", "HST", "AST", "HY", "AY", "HR", "AR"]:
        if c in df:
            df[c] = pd.to_numeric(df[c], errors="coerce")
    if "HY" in df:
        df["HK"] = df.HY + df.HR.fillna(0)
        df["AK"] = df.AY + df.AR.fillna(0)
    return df


def fit(train, stat, date):
    h, a = STATS[stat]
    x = train.dropna(subset=[h, a])
    if len(x) < 150:
        return None
    return SM.fit_poisson(x, h, a, date, dict(SM.P, xi=P["xi"], lam=P["lam"]))


def rates(f, home, away):
    lh = np.exp(f["mu"] + f["home"] + f["att"].get(home, 0.0) + f["dfn"].get(away, 0.0))
    la = np.exp(f["mu"] + f["att"].get(away, 0.0) + f["dfn"].get(home, 0.0))
    return float(lh), float(la)


def referee_walk(df):
    """Per match: the referee's cards per match before this one, vs the league, shrunk. Returns Series aligned to df.index."""
    out = pd.Series(1.0, index=df.index)
    if "Referee" not in df:
        return out
    st, L = {}, [0.0, 0.0]
    for i, r in df.sort_values("date").iterrows():
        ref = str(r.Referee).strip() if pd.notna(r.Referee) else None
        lg = L[0] / L[1] if L[1] else np.nan
        s = st.get(ref) if ref else None
        if s and L[1]:
            out[i] = ((s[0] + P["k_ref"] * lg) / (s[1] + P["k_ref"])) / lg
        tot = r.HK + r.AK if pd.notna(r.HK) and pd.notna(r.AK) else None
        if tot is not None:
            if ref:
                s = st.setdefault(ref, [0.0, 0.0])
                s[0] = s[0] * P["ref_decay"] + tot; s[1] = s[1] * P["ref_decay"] + 1
            L[0] = L[0] * 0.999 + tot; L[1] = L[1] * 0.999 + 1
    return out


def ref_factor_live(df, referee):
    """The named referee's factor from every earlier match in the loaded seasons."""
    if not referee or "Referee" not in df:
        return None, 0
    x = df.dropna(subset=["HK", "AK"]).sort_values("date")
    lg = (x.HK + x.AK).mean()
    m = x[x.Referee.astype(str).str.strip() == referee]
    if m.empty:
        return None, 0
    w = P["ref_decay"] ** np.arange(len(m))[::-1]
    tot = float(((m.HK + m.AK).values * w).sum()); n = float(w.sum())
    return ((tot + P["k_ref"] * lg) / (n + P["k_ref"])) / lg, len(m)


# ---------------------------------------------------------------- distributions
def nb_pmf(mu, r, kmax):
    k = np.arange(kmax + 1)
    return nbinom.pmf(k, r, r / (r + mu))


def total_pmf(lh, la, r, kmax=90):
    ph, pa = nb_pmf(lh, r, kmax), nb_pmf(la, r, kmax)
    return np.convolve(ph, pa)[: kmax + 1]


def diff_pmf(lh, la, r, kmax=60):
    ph, pa = nb_pmf(lh, r, kmax), nb_pmf(la, r, kmax)
    M = np.outer(ph, pa)
    i, j = np.indices(M.shape)
    d = (i - j).ravel(); p = M.ravel()
    ks = np.arange(-kmax, kmax + 1)
    return ks, np.bincount(d + kmax, weights=p, minlength=2 * kmax + 1)


def over_under(pmf, line, side):
    k = np.arange(len(pmf))
    o, pu, u = float(pmf[k > line].sum()), float(pmf[k == line].sum()), float(pmf[k < line].sum())
    s = o + pu + u
    o, pu, u = o / s, pu / s, u / s
    return (o, pu, u) if side == "over" else (u, pu, o)


# ---------------------------------------------------------------- backtest
def predict_league(df, test_seasons):
    df = prep(df)
    df["wk"] = df.date.dt.to_period("W")
    df["ref_f"] = referee_walk(df) if "Referee" in df else 1.0
    rows = []
    for wk, grp in df[df.season.isin(test_seasons)].groupby("wk"):
        d0 = grp.date.min()
        tr = df[(df.date < d0) & (df.date >= d0 - pd.Timedelta(days=int(365 * 2.5)))]
        if (tr.season == grp.season.iloc[0]).sum() < 20:
            continue
        fits = {s: fit(tr, s, d0) for s in STATS}
        for r in grp.itertuples():
            rec = dict(season=r.season, date=r.date, home=r.home, away=r.away, ref_f=getattr(r, "ref_f", 1.0))
            for s, (hc, ac) in STATS.items():
                f = fits[s]
                if f is None or pd.isna(getattr(r, hc, np.nan)):
                    continue
                lh, la = rates(f, r.home, r.away)
                rec.update({f"{s}_lh": lh, f"{s}_la": la, f"{s}_h": getattr(r, hc), f"{s}_a": getattr(r, ac)})
            rows.append(rec)
    return pd.DataFrame(rows)


def nb_ll(y, mu, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + mu)) + y * np.log(mu / (r + mu))


def fit_r(mu, y):
    res = minimize(lambda v: -np.mean(nb_ll(y, mu, np.exp(v[0]))), [2.0], method="Nelder-Mead")
    return float(np.exp(res.x[0]))


def main():
    seasons = D.league_seasons(5)
    test = seasons[2:]
    out = []
    for L in D.LEAGUES:
        df = D.load(L, seasons)
        if df.empty:
            continue
        R = predict_league(df, test)
        if R.empty:
            continue
        R["league"] = L
        out.append(R)
        print(L, len(R), flush=True)
    B = pd.concat(out, ignore_index=True)
    B.to_parquet(path("soccer", "backtest_stats.parquet"))
    summarize(B, test)


def shrink(lam, lg, alpha):
    """Pull a team rate toward the league average on the log scale: alpha = 1 keeps the model, 0 uses the league average."""
    return np.exp(alpha * np.log(lam) + (1 - alpha) * np.log(lg))


def summarize(B, test):
    fit_s, test_s = test[:2], test[2:]
    res = dict(fit_seasons=f"{fit_s[0]}..{fit_s[-1]}", test_seasons=f"{test_s[0]}..{test_s[-1]}", stats={})
    for s in STATS:
        x = B.dropna(subset=[f"{s}_lh", f"{s}_h"]).copy()
        tr, te = x[x.season.isin(fit_s)], x[x.season.isin(test_s)]
        lgm = tr.groupby("league")[[f"{s}_h", f"{s}_a"]].mean()
        for d_ in (tr, te):
            d_["lg_h"] = d_.league.map(lgm[f"{s}_h"]).fillna(tr[f"{s}_h"].mean()).values
            d_["lg_a"] = d_.league.map(lgm[f"{s}_a"]).fillna(tr[f"{s}_a"].mean()).values
        y_tr = np.r_[tr[f"{s}_h"], tr[f"{s}_a"]]

        def fit_alpha(k_tr):
            def nll(v):
                a = 1 / (1 + np.exp(-v[0]))
                mu = np.r_[shrink(tr[f"{s}_lh"].values, tr.lg_h.values, a), shrink(tr[f"{s}_la"].values, tr.lg_a.values, a)] * np.r_[k_tr, k_tr]
                return -np.mean(nb_ll(y_tr, mu, np.exp(v[1])))
            v = minimize(nll, [1.0, 2.0], method="Nelder-Mead").x
            return float(1 / (1 + np.exp(-v[0]))), float(np.exp(v[1])), -nll(v)
        one = np.ones(len(tr))
        alpha, r, ll0 = fit_alpha(one)
        use_ref = False
        if s == "cards":
            alpha2, r2, ll1 = fit_alpha(tr.ref_f.values)
            te_ref = te[te.ref_f.ne(1.0)]
            y2 = np.r_[te_ref[f"{s}_h"], te_ref[f"{s}_a"]]
            mu0 = np.r_[shrink(te_ref[f"{s}_lh"].values, te_ref.lg_h.values, alpha), shrink(te_ref[f"{s}_la"].values, te_ref.lg_a.values, alpha)]
            mu1 = np.r_[shrink(te_ref[f"{s}_lh"].values, te_ref.lg_h.values, alpha2), shrink(te_ref[f"{s}_la"].values, te_ref.lg_a.values, alpha2)] * np.r_[te_ref.ref_f.values, te_ref.ref_f.values]
            l0, l1 = np.mean(nb_ll(y2, mu0, r)), np.mean(nb_ll(y2, mu1, r2))
            use_ref = bool(l1 > l0)
            res["referee_test"] = dict(n=int(len(te_ref)), loglik_without=round(float(l0), 4), loglik_with=round(float(l1), 4), used=use_ref)
            if use_ref:
                alpha, r = alpha2, r2
        ktr = tr.ref_f.values if use_ref else np.ones(len(tr))
        mtr = (shrink(tr[f"{s}_lh"].values, tr.lg_h.values, alpha) + shrink(tr[f"{s}_la"].values, tr.lg_a.values, alpha)) * ktr
        r_total = fit_r(mtr, (tr[f"{s}_h"] + tr[f"{s}_a"]).values)
        k = te.ref_f.values if use_ref else np.ones(len(te))
        lh = shrink(te[f"{s}_lh"].values, te.lg_h.values, alpha) * k
        la = shrink(te[f"{s}_la"].values, te.lg_a.values, alpha) * k
        yh, ya = te[f"{s}_h"].values, te[f"{s}_a"].values
        fh, fa = te.lg_h.values, te.lg_a.values
        P_, Y_, F_ = [], [], []
        for line in LINES[s]:
            po = 1 - nbinom.cdf(np.floor(line), r_total, r_total / (r_total + lh + la))
            pf = 1 - nbinom.cdf(np.floor(line), r_total, r_total / (r_total + fh + fa))
            y = ((yh + ya) > line).astype(float)
            P_.append(np.r_[po, 1 - po]); Y_.append(np.r_[y, 1 - y]); F_.append(np.r_[pf, 1 - pf])
        P_, Y_, F_ = np.concatenate(P_), np.concatenate(Y_), np.concatenate(F_)
        TP, TY, TF = [], [], []
        for line in TEAM_LINES[s]:
            for lam, yy, fl in ((lh, yh, fh), (la, ya, fa)):
                po = 1 - nbinom.cdf(np.floor(line), r, r / (r + lam)); pf = 1 - nbinom.cdf(np.floor(line), r, r / (r + fl))
                y = (yy > line).astype(float)
                TP.append(np.r_[po, 1 - po]); TY.append(np.r_[y, 1 - y]); TF.append(np.r_[pf, 1 - pf])
        TP, TY, TF = np.concatenate(TP), np.concatenate(TY), np.concatenate(TF)
        res["stats"][s] = dict(alpha=alpha, r=r, r_total=r_total, use_ref=use_ref, n_test=int(len(te)), lines=LINES[s], team_lines=TEAM_LINES[s],
                               brier_total=float(np.mean((P_ - Y_) ** 2)), brier_total_flat=float(np.mean((F_ - Y_) ** 2)), bands_total=band_table(P_, Y_),
                               brier_team=float(np.mean((TP - TY) ** 2)), brier_team_flat=float(np.mean((TF - TY) ** 2)), bands_team=band_table(TP, TY),
                               mae_total=float(np.mean(np.abs((yh + ya) - (lh + la)))), mae_total_flat=float(np.mean(np.abs((yh + ya) - (fh + fa)))),
                               league_avg={L_: [float(v1), float(v2)] for L_, v1, v2 in zip(lgm.index, lgm[f"{s}_h"], lgm[f"{s}_a"])})
        z = res["stats"][s]
        print(f"{s:8} keep {alpha:.0%} of team differences, r={r:.1f}, r_total={r_total:.1f}, ref={use_ref}, n={len(te)} | total Brier {z['brier_total']:.4f} vs league avg "
              f"{z['brier_total_flat']:.4f} | team Brier {z['brier_team']:.4f} vs {z['brier_team_flat']:.4f}")
        for b in z["bands_total"]:
            print("      ", b)
    if "referee_test" in res:
        print("referee", res["referee_test"])
    save_cal("soccer_stats", res)
    return res


# ---------------------------------------------------------------- live check
def expected(stat, fx):
    """Expected counts for one fixture row: team ratings shrunk toward the league average, referee factor for cards
    (when the backtest kept it). Returns dict(lh, la, tr, cal, ref, ref_note) or None."""
    df = prep(D.load(fx.Div))
    d0 = pd.Timestamp(fx.date)
    tr = df[(df.date < d0) & (df.date >= d0 - pd.Timedelta(days=int(365 * 2.5)))]
    f = fit(tr, stat, d0)
    if f is None:
        return None
    lh, la = rates(f, fx.home, fx.away)
    cal = load_cal("soccer_stats").get("stats", {}).get(stat, {})
    hc_, ac_ = STATS[stat]
    lh = float(shrink(lh, float(tr[hc_].mean()), cal.get("alpha", 1.0)))
    la = float(shrink(la, float(tr[ac_].mean()), cal.get("alpha", 1.0)))
    ref = str(fx.get("Referee")).strip() if pd.notna(fx.get("Referee", np.nan)) and str(fx.get("Referee")).strip() else None
    ref_note = None
    if stat == "cards" and cal.get("use_ref") and ref:
        rf, n = ref_factor_live(tr, ref)
        if rf:
            lh, la = lh * rf, la * rf
            ref_note = f"{ref}: x{rf:.2f} vs an average referee ({n} earlier matches in the data)"
    return dict(lh=lh, la=la, tr=tr, cal=cal, ref=ref, ref_note=ref_note)


def check_stat(stat, kind, team, opp=None, line=None, side="over", date=None):
    """stat: corners | cards | shots | sot. kind: total | team_total | handicap."""
    from .check import find_fixture
    fx, t, o = find_fixture(team, opp, date)
    if fx is None:
        raise SystemExit(f"No upcoming fixture found for '{team}'" + (f" vs '{opp}'" if opp else "") + " in football-data.co.uk's list.")
    L = fx.Div
    h, a = fx.home, fx.away
    E = expected(stat, fx)
    if E is None:
        raise SystemExit(f"Not enough {LABEL[stat]} data for {D.LEAGUES.get(L, L)}.")
    lh, la, tr, cal, ref, ref_note = E["lh"], E["la"], E["tr"], E["cal"], E["ref"], E["ref_note"]
    r = cal.get("r", 5.0)
    is_home = (t == h)
    if kind == "total":
        rt = cal.get("r_total", r)
        pmf = nb_pmf(lh + la, rt, 120)
        w, pu, l = over_under(pmf, line, side)
        pick = f"{h} v {a} {side} {line:g} {LABEL[stat]}"
        rec = dict(bands=cal.get("bands_total"), summary=(f"Match {LABEL[stat]} over/under at lines {', '.join(map(str, cal.get('lines', [])))}, tested on "
                                                          f"{cal.get('n_test', 0):,} matches (2025-26 and 2026-27, fit on earlier seasons): Brier {cal.get('brier_total', 0):.3f} "
                                                          f"vs {cal.get('brier_total_flat', 0):.3f} for each league's average."))
    elif kind == "team_total":
        lam = lh if is_home else la
        pmf = nb_pmf(lam, r, 90)
        w, pu, l = over_under(pmf, line, side)
        pick = f"{t} {side} {line:g} {LABEL[stat]}"
        rec = dict(bands=cal.get("bands_team"), summary=f"Team {LABEL[stat]} over/under, same test: Brier {cal.get('brier_team', 0):.3f}.")
    else:          # handicap: team's count minus the opponent's, + line
        ks, p = diff_pmf(lh, la, r)
        m = ks if is_home else -ks
        v = m + float(line)
        w, pu, l = float(p[v > 0].sum()), float(p[v == 0].sum()), float(p[v < 0].sum())
        pick = f"{t} {float(line):+g} {LABEL[stat]} handicap"
        rec = dict(bands=cal.get("bands_team"), summary="Handicaps use the same team counts (tested as team totals).")
    hc, ac = STATS[stat]
    cur = tr[tr.season == tr.season.max()]

    def per_game(team_):
        hm, aw = cur[cur.home == team_], cur[cur.away == team_]
        n = len(hm) + len(aw)
        fo = (hm[hc].sum() + aw[ac].sum()) / max(n, 1); ag = (hm[ac].sum() + aw[hc].sum()) / max(n, 1)
        return n, fo, ag

    def last6(team_):
        x = tr[(tr.home == team_) | (tr.away == team_)].tail(6)
        return " ".join(f"{int(r_[hc] if r_.home == team_ else r_[ac])}-{int(r_[ac] if r_.home == team_ else r_[hc])}" for _, r_ in x.iterrows() if pd.notna(r_[hc]))
    nh, fh_, ah_ = per_game(h); na, fa_, aa_ = per_game(a)
    lg = (cur[hc].mean() + cur[ac].mean())
    proj = [("Expected", f"{h} {lh:.2f}, {a} {la:.2f}; total {lh + la:.2f} (league average this season {lg:.2f})"),
            ("How much of the team difference counts", f"{cal.get('alpha', 1.0):.0%} (fit on past seasons; the rest is pulled to the league average because it didn't repeat)")]
    if ref_note:
        proj.append(("Referee", ref_note))
    elif stat == "cards":
        proj.append(("Referee", (f"{ref} named, but the referee effect " if ref else "not named in the fixture file; the referee effect ") +
                     ("isn't applied" if not cal.get("use_ref") else "needs a named referee") ))
    proj.append((f"Chance", f"{w:.1%}" + (f", push {pu:.1%}" if pu > 0.001 else "")))
    teams = [(f"{h} this season", f"{fh_:.1f} {LABEL[stat]} for, {ah_:.1f} against per match ({nh} matches); last 6 (for-against): {last6(h)}"),
             (f"{a} this season", f"{fa_:.1f} for, {aa_:.1f} against per match ({na} matches); last 6: {last6(a)}")]
    sec = [("Projection", proj), ("Teams", teams)]
    checks = [Check("warn", f"No betting-line history for {LABEL[stat]} in the data: model only, tested against results (see record). "
                            + ("Card rules differ by book (some count a red as 2): this counts every yellow and red as 1." if stat == "cards" else ""))]
    when = f"{pd.Timestamp(fx.date):%a %b %-d} {fx.get('Time', '')} UK time"
    model = (f"Per-league {LABEL[stat]} ratings for and against (recent matches weighted most, shrunk toward average), refit before every "
             "matchday; negative binomial counts with dispersion fit on past seasons" + ("; referee factor for cards" if stat == "cards" else "") + ".")
    other = {"total": f"{'under' if side == 'over' else 'over'} {line:g}", "team_total": f"{'under' if side == 'over' else 'over'} {line:g}",
             "handicap": f"{a if is_home else h} {-float(line or 0):+g}"}[kind]
    return Verdict("Soccer", pick, f"{h} v {a}, {D.LEAGUES.get(L, L)}, {when}", w, pu, l, sec, checks, model, rec, None, other)


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "--summarize":
        summarize(pd.read_parquet(path("soccer", "backtest_stats.parquet")), D.league_seasons(5)[2:])
    else:
        main()
