"""NFL research round 2 (Nov 29, 2026): ideas the first round never tried. Same harness as research/nfl_tests.py:
each idea is a pre-game number (only earlier weeks of that season) that scales the yardage engine's walk-forward
distribution by factor^b; b fit on 2022-23 and scored on 2024-25, then the reverse. Score: Brier at the stand-in line (x10^4).
Distribution-shape ideas are scored with CRPS over the engine's quantiles instead (the stand-in line sits near the median,
where spread barely matters).
python research/nfl_tests2.py            (player props)
python research/nfl_tests2.py games      (game level, against the closing spread and total)"""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
DN = "data/nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
YEARS = range(2021, 2026)

G = pd.read_csv(f"{DN}/games.csv")
G = G[G.game_type == "REG"].copy()
TZ = {"ARI": "MT", "ATL": "ET", "BAL": "ET", "BUF": "ET", "CAR": "ET", "CHI": "CT", "CIN": "ET", "CLE": "ET", "DAL": "CT", "DEN": "MT", "DET": "ET", "GB": "CT",
      "HOU": "CT", "IND": "ET", "JAX": "ET", "KC": "CT", "LA": "PT", "LAC": "PT", "LV": "PT", "MIA": "ET", "MIN": "CT", "NE": "ET", "NO": "CT", "NYG": "ET",
      "NYJ": "ET", "PHI": "ET", "PIT": "ET", "SEA": "PT", "SF": "PT", "TB": "ET", "TEN": "CT", "WAS": "ET"}
OFF = {"ET": 0, "CT": 1, "MT": 2, "PT": 3}


def pbp(cols):
    out = []
    for y in YEARS:
        d = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=cols)
        out.append(d[d.season_type == "REG"])
    return pd.concat(out, ignore_index=True)


def p_over(q, L, s):
    return 1 - np.interp(L, np.asarray(q) * s, QS, left=0.0, right=1.0)


def run(R, name, mks, col):
    """One-at-a-time test (identical to round 1)."""
    from scipy.optimize import minimize_scalar
    out = []
    for mk in mks:
        x = R[(R.mk == mk) & R[col].notna() & np.isfinite(R[col]) & (R[col] > 0)]
        if len(x) < 300:
            continue
        gains = []
        for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
            tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
            ytr = (tr.actual > tr.line).values.astype(float); yte = (te.actual > te.line).values.astype(float)
            Qtr, Ltr, Ftr = list(tr.q), tr.line.values, tr[col].values
            loss = lambda b: np.mean((np.array([p_over(q, L, f ** b) for q, L, f in zip(Qtr, Ltr, Ftr)]) - ytr) ** 2)
            best = min(((b, loss(b)) for b in np.linspace(-1.5, 1.5, 31)), key=lambda z: z[1])
            rf = minimize_scalar(loss, bounds=(best[0] - 0.12, best[0] + 0.12), method="bounded", options=dict(xatol=1e-3))
            if rf.fun < best[1]:
                best = (float(rf.x), float(rf.fun))
            p0 = np.array([p_over(q, L, 1.0) for q, L in zip(te.q, te.line)]); p1 = np.array([p_over(q, L, f ** best[0]) for q, L, f in zip(te.q, te.line, te[col])])
            gains.append((round(1e4 * (np.mean((p0 - yte) ** 2) - np.mean((p1 - yte) ** 2)), 2), round(best[0], 3), len(te), int((te[col] != 1).sum())))
        out.append(dict(idea=name, market=mk, gain_a=gains[0][0], gain_b=gains[1][0], b_a=gains[0][1], b_b=gains[1][1], n=gains[0][2] + gains[1][2],
                        n_active=gains[0][3] + gains[1][3],
                        passes=bool(min(gains[0][0], gains[1][0]) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1]) and abs(gains[0][1]) > 0.002)))
    return out


def base():
    R = pd.DataFrame(pd.read_pickle(f"{DN}/yards_validation.pkl"))
    R = R[R.line.notna() & (R.actual != R.line)].copy()
    R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) | ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) | (R.mk == "passyd")]
    W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet") for y in YEARS])
    W = W[W.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
    R = R.merge(W[["player_id", "season", "week", "team", "opponent_team"]].rename(columns={"player_id": "pid"}), on=["pid", "season", "week"], how="left")
    return R, W


def team_games(W):
    """Every (season, team, week) a team played, from the schedule."""
    rows = []
    for g in G.itertuples():
        for t, o, home in ((g.home_team, g.away_team, 1), (g.away_team, g.home_team, 0)):
            rows.append(dict(season=g.season, week=g.week, team=t, opp=o, home=home, game_id=g.game_id, spread=(g.spread_line if home else -g.spread_line),
                             total=g.total_line, rest=(g.home_rest if home else g.away_rest), opp_rest=(g.away_rest if home else g.home_rest),
                             referee=g.referee, gametime=g.gametime, location=g.location, home_team=g.home_team))
    return pd.DataFrame(rows)


# ---------------------------------------------------------------- features
def f_injury_tag(R):
    inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet") for y in range(2022, 2026)])
    inj = inj[inj.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"], keep="last")
    x = inj[["season", "week", "gsis_id", "report_status", "practice_status"]].rename(columns={"gsis_id": "pid"})
    R = R.merge(x, on=["pid", "season", "week"], how="left")
    R["f_q"] = np.where(R.report_status == "Questionable", np.e, 1.0)
    R["f_dnp"] = np.where(R.practice_status.astype(str).str.startswith("Did Not"), np.e, 1.0)
    R["f_lim"] = np.where(R.practice_status.astype(str).str.startswith("Limited"), np.e, 1.0)
    R["f_listed"] = np.where(R.report_status.isin(["Questionable", "Doubtful"]) | R.practice_status.astype(str).str.match("(Did Not|Limited)"), np.e, 1.0)
    return R


def f_back(R, W, TG):
    """First game back: the player sat out his team's previous game(s) this season after playing earlier."""
    played = W.groupby(["player_id", "season"]).week.apply(set).to_dict()
    tweeks = TG.groupby(["team", "season"]).week.apply(sorted).to_dict()
    fb, fb2 = [], []
    for r in R.itertuples():
        pw = played.get((r.pid, r.season), set()); tw = [w for w in tweeks.get((r.team, r.season), []) if w < r.week]
        if not tw or not any(w in pw for w in tw[:-1] + [tw[-1]]):
            fb.append(1.0); fb2.append(1.0); continue
        missed_last = tw[-1] not in pw
        streak = 0
        for w in reversed(tw):
            if w in pw:
                break
            streak += 1
        earlier = any(w in pw for w in tw)
        fb.append(np.e if (missed_last and earlier) else 1.0)
        fb2.append(np.e if (streak >= 2 and earlier) else 1.0)
    R["f_back"] = fb; R["f_back2"] = fb2
    return R


def f_returning(R, W, TG):
    """Teammates with a real share (12%+ targets / 20%+ carries) who missed the team's previous game and play this week:
    the player's recent share was propped up by their absence."""
    W = W.copy()
    for col in ("targets", "carries"):
        W[col + "_sh"] = W[col] / W.groupby(["team", "season", "week"])[col].transform("sum").replace(0, np.nan)
    tweeks = TG.groupby(["team", "season"]).week.apply(sorted).to_dict()
    out = {}
    for (s, t), grp in W.groupby(["season", "team"]):
        weeks = tweeks.get((t, s), [])
        for i, w in enumerate(weeks):
            if i < 2:
                continue
            before = grp[grp.week < w]; prev = weeks[i - 1]
            now = set(grp[grp.week == w].player_id); last = set(grp[grp.week == prev].player_id)
            res = {}
            for col, thr in (("targets_sh", 0.12), ("carries_sh", 0.20)):
                sh = before.groupby("player_id")[col].mean(); cnt = before.groupby("player_id").size()
                regs = sh[(sh >= thr) & (cnt >= 2)]
                res[col] = {p: v for p, v in regs.items() if p in now and p not in last}
            out[(s, t, w)] = res
    rt, rc = [], []
    for r in R.itertuples():
        res = out.get((r.season, r.team, r.week), {})
        rt.append(np.exp(sum(v for p, v in res.get("targets_sh", {}).items() if p != r.pid)))
        rc.append(np.exp(sum(v for p, v in res.get("carries_sh", {}).items() if p != r.pid)))
    R["f_ret"] = rt; R["f_ret_car"] = rc
    return R


def f_absences(R, TG):
    """Snap-weighted absences from the injury report: the opponent's defensive backs / front seven, and his own linemen.
    Weight = the missing player's share of snaps so far this season (round 1 tried plain counts and failed)."""
    inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet") for y in range(2022, 2026)])
    inj = inj[(inj.game_type == "REG") & inj.report_status.isin(["Out", "Doubtful"])].drop_duplicates(["season", "week", "gsis_id"])
    pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("gsis_id")
    SN = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet") for y in range(2022, 2026)])
    SN = SN[SN.game_type == "REG"]
    inj = inj.merge(pl, on="gsis_id", how="left")
    rows = []
    for (s, t, w), grp in inj.groupby(["season", "team", "week"]):
        sn = SN[(SN.season == s) & (SN.team == t) & (SN.week < w)]
        d_pct = sn.groupby("pfr_player_id").defense_pct.mean(); o_pct = sn.groupby("pfr_player_id").offense_pct.mean()
        db = front = ol = 0.0
        for r in grp.itertuples():
            pos = str(r.position)
            if pos in ("CB", "S", "FS", "SS", "DB"):
                db += float(d_pct.get(r.pfr_id, 0.0))
            elif pos in ("DE", "DT", "NT", "DL", "LB", "OLB", "ILB", "MLB", "EDGE"):
                front += float(d_pct.get(r.pfr_id, 0.0))
            elif pos in ("T", "G", "C", "OT", "OG", "OL"):
                ol += float(o_pct.get(r.pfr_id, 0.0))
        rows.append(dict(season=s, team=t, week=w, db_snap=db, front_snap=front, ol_snap=ol))
    A = pd.DataFrame(rows)
    R = R.merge(A[["season", "week", "team", "db_snap", "front_snap"]].rename(columns={"team": "opponent_team", "db_snap": "opp_db_snap", "front_snap": "opp_front_snap"}),
                on=["season", "week", "opponent_team"], how="left")
    R = R.merge(A[["season", "week", "team", "ol_snap"]], on=["season", "week", "team"], how="left")
    for c in ("opp_db_snap", "opp_front_snap", "ol_snap"):
        R[c] = R[c].fillna(0.0); R["f_" + c] = np.exp(R[c])
    return R


def f_script(R, P, TG):
    """Game-script sensitivity: his share of his team's targets (carries) when trailing by 8+ vs leading by 8+, so far this
    season (shrunk), applied to how much this game's spread says his team will trail."""
    P = P[P.play_type.isin(["pass", "run"])].copy()
    P["state"] = np.select([P.score_differential <= -8, P.score_differential >= 8], ["trail", "lead"], "mid")
    rows = []
    for kind, idcol, filt in (("tgt", "receiver_player_id", P.play_type == "pass"), ("car", "rusher_player_id", P.play_type == "run")):
        x = P[filt & P[idcol].notna()]
        tot = x.groupby(["season", "week", "posteam", "state"]).size().rename("team_n").reset_index()
        me = x.groupby(["season", "week", "posteam", idcol, "state"]).size().rename("n").reset_index()
        me = me.merge(tot, on=["season", "week", "posteam", "state"])
        # also team plays in states where he had none: approximate by his team's totals for games he appeared in
        rows.append((kind, idcol, me, tot))
    feats = {}
    for kind, idcol, me, tot in rows:
        me = me.sort_values(["season", "week"])
        for (s, pid_), grp in me.groupby(["season", idcol]):
            weeks = sorted(grp.week.unique())
            for w in range(1, 19):
                past = grp[grp.week < w]
                if past.week.nunique() < 3:
                    continue
                team = past.posteam.iloc[-1]
                tp = tot[(tot.season == s) & (tot.posteam == team) & tot.week.isin(past.week.unique())]
                def share(st, k=15.0):
                    n = past[past.state == st].n.sum(); d = tp[tp.state == st].team_n.sum()
                    allsh = past.n.sum() / max(tp.team_n.sum(), 1)
                    return (n + k * allsh) / (d + k)
                tr_, ld_ = share("trail"), share("lead")
                slope = (tr_ - ld_) / max(tr_ + ld_, 1e-9)
                feats[(kind, s, pid_, w)] = slope
    sp = TG.set_index(["season", "team", "week"]).spread
    ft, fc = [], []
    for r in R.itertuples():
        x = sp.get((r.season, r.team, r.week), np.nan)
        x = 0.0 if pd.isna(x) else -float(x) / 7.0           # + when his team is expected to trail
        ft.append(np.exp(feats.get(("tgt", r.season, r.pid, r.week), 0.0) * x))
        fc.append(np.exp(feats.get(("car", r.season, r.pid, r.week), 0.0) * x))
    R["f_script_tgt"] = ft; R["f_script_car"] = fc
    return R


def f_pace(R, P, TG):
    """Neutral pace: seconds between snaps (same drive, score within 7, quarters 1-3), team and opponent, so far this season."""
    x = P[P.play_type.isin(["pass", "run"])].sort_values(["game_id", "play_id"]).copy()
    x["dt"] = x.groupby(["game_id", "drive"]).game_seconds_remaining.diff(-1)
    x = x[(x.dt > 5) & (x.dt < 60) & (x.qtr <= 3) & (x.score_differential.abs() <= 7)]
    wk = x.groupby(["season", "posteam", "week"]).dt.agg(["sum", "count"]).reset_index()
    lg = x.groupby("season").dt.mean().to_dict()
    def pre(team, s, w):
        y = wk[(wk.season == s) & (wk.posteam == team) & (wk.week < w)]
        return (y["sum"].sum() + 150 * lg[s]) / (y["count"].sum() + 150) if s in lg else np.nan
    cache = {}
    fp = []
    for r in R.itertuples():
        k = (r.season, r.team, r.opponent_team, r.week)
        if k not in cache:
            a, b = pre(r.team, r.season, r.week), pre(r.opponent_team, r.season, r.week)
            cache[k] = lg.get(r.season, np.nan) / ((a + b) / 2) if pd.notna(a) and pd.notna(b) else np.nan
        fp.append(cache[k])
    R["f_pace"] = fp
    return R


def f_referee(R, P, TG):
    """Head referee's game length: offensive plays per game in his earlier games (all seasons before this game), shrunk."""
    plays = P[P.play_type.isin(["pass", "run"])].groupby(["season", "week", "game_id"]).size().rename("plays").reset_index()
    g = G[["game_id", "season", "week", "referee"]].merge(plays, on=["game_id", "season", "week"])
    g = g.sort_values(["season", "week"]).reset_index(drop=True)
    # strictly walk-forward: the league average and each referee's average use only games from earlier weeks
    g["key"] = g.season * 100 + g.week
    lg_before = {}
    for k in sorted(g.key.unique()):
        prev = g[(g.key < k) & (g.key >= k - 300)]           # about the last three seasons
        lg_before[k] = prev.plays.mean() if len(prev) else np.nan
    vals = {}
    for ref, grp in g.groupby("referee"):
        hist = []
        for r in grp.itertuples():
            lg = lg_before.get(r.key, np.nan)
            past = [p for kk, p in hist if r.key - 300 <= kk < r.key]
            if pd.notna(lg):
                vals[r.game_id] = ((sum(p - lg for p in past) / (len(past) + 8)) + lg) / lg
            hist.append((r.key, r.plays))
    gid = TG.set_index(["season", "team", "week"]).game_id
    R["f_ref"] = [vals.get(gid.get((r.season, r.team, r.week)), np.nan) for r in R.itertuples()]
    return R


def f_rest_travel(R, TG):
    t = TG.set_index(["season", "team", "week"])
    fb, fob, fclk = [], [], []
    for r in R.itertuples():
        k = (r.season, r.team, r.week)
        if k not in t.index:
            fb.append(np.nan); fob.append(np.nan); fclk.append(np.nan); continue
        row = t.loc[k]
        fb.append(np.e if row.rest >= 13 else 1.0)
        fob.append(np.e if row.opp_rest >= 13 else 1.0)
        # body clock: a Pacific / Mountain team playing a 1 PM ET game in the Eastern time zone
        hour = int(str(row.gametime).split(":")[0]) if pd.notna(row.gametime) else 13
        early = hour <= 13 and TZ.get(row.home_team) == "ET"
        fclk.append(np.e if (early and OFF.get(TZ.get(r.team), 0) >= 2 and row.home == 0) else 1.0)
    R["f_bye"] = fb; R["f_opp_bye"] = fob; R["f_clock"] = fclk
    return R


def f_yac_allowed(R, P):
    x = P[(P.play_type == "pass") & (P.complete_pass == 1)]
    wk = x.groupby(["season", "defteam", "week"]).yards_after_catch.agg(["sum", "count"]).reset_index()
    lg = x.groupby("season").yards_after_catch.mean().to_dict()
    cache = {}
    out = []
    for r in R.itertuples():
        k = (r.season, r.opponent_team, r.week)
        if k not in cache:
            y = wk[(wk.season == r.season) & (wk.defteam == r.opponent_team) & (wk.week < r.week)]
            cache[k] = ((y["sum"].sum() + 60 * lg[r.season]) / (y["count"].sum() + 60)) / lg[r.season] if r.season in lg else np.nan
        out.append(cache[k])
    R["f_yac_allowed"] = out
    return R


def crps(q, y, s=1.0, med=None):
    """Pinball loss averaged over the engine's quantiles (a CRPS approximation); s scales the spread around the median."""
    q = np.asarray(q, float)
    m = q[10] if med is None else med
    qq = m + (q - m) * s
    return float(np.mean([max(t * (y - v), (t - 1) * (y - v)) for t, v in zip(QS, qq)]))


def dispersion_test(R, W):
    """Player-specific spread: his own game-to-game coefficient of variation so far (6+ games) vs the engine's, applied to the
    spread of the predicted distribution. Scored by CRPS and by Brier at lines one standard deviation either side of the median."""
    col = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}
    W = W.copy()
    out = []
    for mk, c in col.items():
        g = W.groupby(["player_id", "season"])[c]
        W[f"cv_{mk}"] = g.transform(lambda s: (s.shift().expanding(min_periods=6).std() / s.shift().expanding(min_periods=6).mean().clip(lower=1)))
    for mk in col:
        x = R[R.mk == mk].merge(W[["player_id", "season", "week", f"cv_{mk}"]].rename(columns={"player_id": "pid"}), on=["pid", "season", "week"], how="left")
        x = x[x[f"cv_{mk}"].notna() & (x[f"cv_{mk}"] > 0)]
        if len(x) < 300:
            continue
        q = np.stack(x.q.values)
        eng_cv = (q[:, 17] - q[:, 3]) / 2.07 / np.clip(x["mean"].values, 1, None)       # 85th-15th percentile spread as a std proxy
        x["ratio"] = x[f"cv_{mk}"].values / np.clip(eng_cv, 1e-3, None)
        gains = []
        for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
            tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
            loss = lambda b: np.mean([crps(qv, a, rt ** b) for qv, a, rt in zip(tr.q, tr.actual, tr.ratio)])
            b = min(np.linspace(-0.6, 0.6, 25), key=loss)
            c0 = np.mean([crps(qv, a, 1.0) for qv, a in zip(te.q, te.actual)])
            c1 = np.mean([crps(qv, a, rt ** b) for qv, a, rt in zip(te.q, te.actual, te.ratio)])
            # Brier at median +/- one engine sd
            def brier(sc):
                ps, ys = [], []
                for qv, a, rt, mu in zip(te.q, te.actual, te.ratio, te["mean"]):
                    qv = np.asarray(qv, float); m = qv[10]; sd = (qv[17] - qv[3]) / 2.07
                    for L in (m - sd, m + sd):
                        L = np.floor(L) + 0.5
                        qq = m + (qv - m) * (rt ** b if sc else 1.0)
                        ps.append(1 - np.interp(L, qq, QS, left=0.0, right=1.0)); ys.append(float(a > L))
                return np.mean((np.array(ps) - np.array(ys)) ** 2)
            gains.append((round(1e4 * (c0 - c1) / max(c0, 1e-9), 2), round(1e4 * (brier(False) - brier(True)), 2), round(float(b), 3), len(te)))
        out.append(dict(idea="Player-specific spread (his game-to-game variation vs the engine's)", market=mk, crps_gain_a=gains[0][0], crps_gain_b=gains[1][0],
                        brier_tails_a=gains[0][1], brier_tails_b=gains[1][1], b_a=gains[0][2], b_b=gains[1][2], n=gains[0][3] + gains[1][3],
                        passes=bool(min(gains[0][0], gains[1][0]) > 0 and min(gains[0][1], gains[1][1]) >= 0.5 and np.sign(gains[0][2]) == np.sign(gains[1][2]))))
    return out


def player_round():
    R, W = base()
    TG = team_games(W)
    P = pbp(["season", "week", "game_id", "play_id", "season_type", "posteam", "defteam", "play_type", "receiver_player_id", "rusher_player_id",
             "score_differential", "qtr", "game_seconds_remaining", "drive", "yards_after_catch", "complete_pass"])
    steps = [("injury tags", lambda R: f_injury_tag(R)), ("first game back", lambda R: f_back(R, W, TG)), ("returning teammates", lambda R: f_returning(R, W, TG)),
             ("absences", lambda R: f_absences(R, TG)), ("script", lambda R: f_script(R, P, TG)), ("pace", lambda R: f_pace(R, P, TG)),
             ("referee", lambda R: f_referee(R, P, TG)), ("rest/travel", lambda R: f_rest_travel(R, TG)), ("yac allowed", lambda R: f_yac_allowed(R, P))]
    for nm, fn in steps:
        R = fn(R); print("built", nm, flush=True)
    R.to_pickle("data/nfl/research2_features.pkl")
    ideas = [
        ("Own injury tag: Questionable but active", ["recyd", "rec", "rushyd", "passyd"], "f_q"),
        ("Own practice: did not practice (latest report) but active", ["recyd", "rec", "rushyd", "passyd"], "f_dnp"),
        ("Own practice: limited (latest report)", ["recyd", "rec", "rushyd", "passyd"], "f_lim"),
        ("Own injury listing of any kind", ["recyd", "rec", "rushyd", "passyd"], "f_listed"),
        ("First game back (missed his team's previous game)", ["recyd", "rec", "rushyd", "passyd"], "f_back"),
        ("First game back after 2+ missed games", ["recyd", "rec", "rushyd"], "f_back2"),
        ("Returning teammates' target share (competition back)", ["recyd", "rec"], "f_ret"),
        ("Returning teammates' carry share (competition back)", ["rushyd"], "f_ret_car"),
        ("Opponent DBs out, weighted by snap share", ["passyd", "recyd", "rec"], "f_opp_db_snap"),
        ("Opponent front seven out, weighted by snap share", ["passyd", "rushyd"], "f_opp_front_snap"),
        ("Own offensive linemen out, weighted by snap share", ["passyd", "rushyd"], "f_ol_snap"),
        ("Game-script sensitivity x spread (targets)", ["recyd", "rec"], "f_script_tgt"),
        ("Game-script sensitivity x spread (carries)", ["rushyd"], "f_script_car"),
        ("Neutral pace, team + opponent", ["passyd", "recyd", "rec", "rushyd"], "f_pace"),
        ("Head referee's plays per game", ["passyd", "recyd", "rec", "rushyd"], "f_ref"),
        ("Coming off a bye", ["passyd", "recyd", "rec", "rushyd"], "f_bye"),
        ("Opponent coming off a bye", ["passyd", "recyd", "rec", "rushyd"], "f_opp_bye"),
        ("Body clock: West/Mountain team at a 1 PM ET road game", ["passyd", "recyd", "rec", "rushyd"], "f_clock"),
        ("Opponent yards after catch allowed", ["recyd"], "f_yac_allowed"),
    ]
    res = []
    for i in ideas:
        r = run(R, *i); res += r
        for z in r:
            print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea']:56} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  strength {z['b_a']:+.3f} / {z['b_b']:+.3f}  "
                  f"n={z['n']} active={z['n_active']}", flush=True)
    d = dispersion_test(R, W)
    for z in d:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea']:56} {z['market']:7} CRPS {z['crps_gain_a']:+.2f} / {z['crps_gain_b']:+.2f} (x1e4 relative)  "
              f"tail Brier {z['brier_tails_a']:+.2f} / {z['brier_tails_b']:+.2f}  strength {z['b_a']:+.3f} / {z['b_b']:+.3f}", flush=True)
    json.dump(dict(one_at_a_time=res, dispersion=d), open("research/nfl_results_round2.json", "w"), indent=1, default=str)


# ---------------------------------------------------------------- game level (against the closing line)
def game_round():
    """Does anything move the result away from the closing spread / total? Residual regressed on each feature, fit on
    2022-23 and scored on 2024-25 and the reverse: Brier of P(home covers) / P(over) vs the line alone (0.5)."""
    from scipy.stats import norm
    P = pbp(["season", "week", "game_id", "play_id", "season_type", "posteam", "defteam", "play_type", "interception", "fumble_lost", "qb_dropback"])
    g = G[G.season.between(2021, 2025) & G.result.notna() & G.spread_line.notna()].copy()
    g["resid_m"] = g["result"] - g["spread_line"]; g["resid_t"] = g["total"] - g["total_line"]
    # referee points: average total points vs the closing total in his earlier games
    g = g.sort_values(["season", "week"])
    rv = {}
    for ref, grp in g.groupby("referee"):
        cum, n = 0.0, 0
        for r in grp.itertuples():
            rv[r.game_id] = cum / (n + 10); cum += r.resid_t; n += 1
    g["x_ref_total"] = g.game_id.map(rv)
    g["x_rest"] = (g.home_rest - g.away_rest).clip(-7, 7) / 7
    g["x_bye"] = (g.home_rest >= 13).astype(float) - (g.away_rest >= 13).astype(float)
    hour = g.gametime.astype(str).str.split(":").str[0].astype(float)
    g["x_clock"] = [(-1.0 if (h <= 13 and OFF.get(TZ.get(a), 0) >= 2 and TZ.get(hm) == "ET") else 0.0) for h, a, hm in zip(hour, g.away_team, g.home_team)]
    # turnover luck: season-to-date turnover margin per game (luck-heavy; does the line over-react?)
    to = P[P.play_type.notna()].copy()
    to["to"] = to.interception.fillna(0) + to.fumble_lost.fillna(0)
    tw = to.groupby(["season", "week", "posteam"]).to.sum().rename("give").reset_index()
    tk = to.groupby(["season", "week", "defteam"]).to.sum().rename("take").reset_index().rename(columns={"defteam": "posteam"})
    tm = tw.merge(tk, on=["season", "week", "posteam"], how="outer").fillna(0); tm["margin"] = tm["take"] - tm["give"]
    def pre_to(team, s, w):
        y = tm[(tm.season == s) & (tm.posteam == team) & (tm.week < w)]
        return y.margin.sum() / max(len(y), 1) if len(y) >= 3 else 0.0
    g["x_to_luck"] = [pre_to(h, s, w) - pre_to(a, s, w) for h, a, s, w in zip(g.home_team, g.away_team, g.season, g.week)]
    res = []
    for target, xs in (("resid_m", ["x_rest", "x_bye", "x_clock", "x_to_luck"]), ("resid_t", ["x_ref_total"])):
        for xc in xs:
            gains = []
            for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
                tr, te = g[g.season.isin(tr_s) & g[xc].notna()], g[g.season.isin(te_s) & g[xc].notna()]
                b = float(np.polyfit(tr[xc], tr[target], 1)[0]) if tr[xc].std() > 0 else 0.0
                sd = 13.5 if target == "resid_m" else 13.0
                y = (te[target] > 0).astype(float)
                keep = te[target] != 0
                p1 = norm.cdf(b * te[xc] / sd)
                gains.append((round(1e4 * (np.mean((0.5 - y[keep]) ** 2) - np.mean((p1[keep] - y[keep]) ** 2)), 2), round(b, 3), int(keep.sum())))
            res.append(dict(feature=xc, target=target, gain_a=gains[0][0], gain_b=gains[1][0], b_a=gains[0][1], b_b=gains[1][1], n=gains[0][2] + gains[1][2],
                            passes=bool(min(gains[0][0], gains[1][0]) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1]))))
            z = res[-1]
            print(f"{'PASS' if z['passes'] else 'fail'}  {xc:12} on {target}: gain {z['gain_a']:+.2f} / {z['gain_b']:+.2f}  slope {z['b_a']:+.3f} / {z['b_b']:+.3f}  n={z['n']}", flush=True)
    json.dump(res, open("research/nfl_results_round2_games.json", "w"), indent=1, default=str)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "games":
        game_round()
    else:
        player_round()
