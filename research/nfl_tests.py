"""Out-of-sample tests of NFL prop ideas found online, on the yardage engine's walk-forward predictions (2022-2025).
Each idea is a pre-game number (built only from earlier weeks) that scales the engine's predicted distribution by factor^b.
b is fit on 2022-23 and scored on 2024-25, then fit on 2024-25 and scored on 2022-23. Score: Brier at the stand-in line.
python research/nfl_tests.py"""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
DN = "data/nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
R = pd.DataFrame(pd.read_pickle(f"{DN}/yards_validation.pkl"))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) | ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) | (R.mk == "passyd")]
W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet") for y in range(2021, 2026)])
W = W[W.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
R = R.merge(W[["player_id", "season", "week", "team", "opponent_team"]].rename(columns={"player_id": "pid"}), on=["pid", "season", "week"], how="left")

def pre(df, keys, cols, min_games=2):
    """Season-to-date sums before each week, per keys (+season)."""
    g = df.groupby(keys + ["season"])      # df is already in (season, week) order
    out = df[keys + ["season", "week"]].copy()
    for c in cols:
        out[c] = g[c].cumsum() - df[c]
    out["n_games"] = g.cumcount()
    out.loc[out.n_games < min_games, cols] = np.nan
    return out

# ---------------- player usage features
Wp = W.copy()
team_t = Wp.groupby(["team", "season", "week"]).targets.transform("sum")
team_ay = Wp.groupby(["team", "season", "week"]).receiving_air_yards.transform("sum")
Wp["tgt_sh"] = Wp.targets / team_t.replace(0, np.nan); Wp["ay_sh"] = Wp.receiving_air_yards / team_ay.replace(0, np.nan)
P = pre(Wp, ["player_id"], ["targets", "receiving_air_yards", "receptions", "receiving_yards", "receiving_yards_after_catch", "carries", "rushing_yards"])
# per-player season-to-date shares
Pt = Wp.groupby(["player_id", "season"])          # Wp is in (season, week) order; transforms stay index-aligned with P
P["tsh_std"] = Pt.tgt_sh.transform(lambda s: s.shift().expanding(min_periods=2).mean())
P["aysh_std"] = Pt.ay_sh.transform(lambda s: s.shift().expanding(min_periods=2).mean())
P["tsh_l3"] = Pt.tgt_sh.transform(lambda s: s.shift().rolling(3, min_periods=3).mean())
P["ry_l3"] = Pt.receiving_yards.transform(lambda s: s.shift().rolling(3, min_periods=3).mean())
P["ry_std"] = Pt.receiving_yards.transform(lambda s: s.shift().expanding(min_periods=3).mean())
P["rush_l3"] = Pt.rushing_yards.transform(lambda s: s.shift().rolling(3, min_periods=3).mean())
P["rush_std"] = Pt.rushing_yards.transform(lambda s: s.shift().expanding(min_periods=3).mean())
P["pass_l3"] = Pt.passing_yards.transform(lambda s: s.shift().rolling(3, min_periods=3).mean())
P["pass_std"] = Pt.passing_yards.transform(lambda s: s.shift().expanding(min_periods=3).mean())
P["adot"] = P.receiving_air_yards / P.targets.replace(0, np.nan)
P = P.rename(columns={"player_id": "pid"})
R = R.merge(P[["pid", "season", "week", "tsh_std", "aysh_std", "tsh_l3", "adot", "ry_l3", "ry_std", "rush_l3", "rush_std", "pass_l3", "pass_std"]], on=["pid", "season", "week"], how="left")
pos_adot = R.groupby("pos").adot.transform("median")
R["f_adot"] = R.adot / pos_adot
R["f_wopr"] = (1.5 * R.tsh_std + 0.7 * R.aysh_std) / (2.2 * R.tsh_std)
R["f_hot_rec"] = R.ry_l3 / R.ry_std; R["f_hot_rush"] = R.rush_l3 / R.rush_std; R["f_hot_pass"] = R.pass_l3 / R.pass_std
R["f_trend_tsh"] = R.tsh_l3 / R.tsh_std

# ---------------- snap share trend
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
SN = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet") for y in range(2021, 2026)])
SN = SN[SN.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
SN = SN.sort_values(["season", "week"]).reset_index(drop=True); g = SN.groupby(["gsis_id", "season"])
SN["snap_l2"] = g.offense_pct.transform(lambda s: s.shift().rolling(2, min_periods=2).mean())
SN["snap_std"] = g.offense_pct.transform(lambda s: s.shift().expanding(min_periods=3).mean())
R = R.merge(SN[["gsis_id", "season", "week", "snap_l2", "snap_std"]].rename(columns={"gsis_id": "pid"}).drop_duplicates(["pid", "season", "week"]), on=["pid", "season", "week"], how="left")
R["f_snap"] = R.snap_l2 / R.snap_std

# ---------------- vacated targets: teammates with 12%+ season target share who did not play this week
Wp["tsh_pre"] = Wp.groupby(["player_id", "season"]).tgt_sh.transform(lambda s: s.shift().expanding(min_periods=2).mean())
last = Wp[["player_id", "season", "week", "team", "tsh_pre"]]
rows = []
for (s, t), grp in Wp.groupby(["season", "team"]):
    weeks = sorted(grp.week.unique())
    for i, w in enumerate(weeks[1:], 1):
        before = grp[grp.week < w]
        sh = before.groupby("player_id").tgt_sh.mean()
        cnt = before.groupby("player_id").size()
        regulars = sh[(sh >= 0.12) & (cnt >= 2)].index
        played = set(grp[grp.week == w].player_id)
        vac = sh[[p for p in regulars if p not in played]].sum()
        rows.append(dict(season=s, team=t, week=w, vacated=vac))
VAC = pd.DataFrame(rows)
# vacated carries: teammates with 20%+ of the team's carries who did not play this week
Wp["car_sh"] = Wp.carries / Wp.groupby(["team", "season", "week"]).carries.transform("sum").replace(0, np.nan)
rows = []
for (s_, t), grp in Wp.groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]
        sh = before.groupby("player_id").car_sh.mean(); cnt = before.groupby("player_id").size()
        regulars = sh[(sh >= 0.20) & (cnt >= 2)].index
        played = set(grp[grp.week == w].player_id)
        rows.append(dict(season=s_, team=t, week=w, vac_car=sh[[p for p in regulars if p not in played]].sum()))
VACC = pd.DataFrame(rows)
R = R.merge(VAC, on=["season", "team", "week"], how="left")
R["f_vac"] = 1 + R.vacated.fillna(0)
R = R.merge(VACC, on=["season", "team", "week"], how="left")
R["f_vac_car"] = 1 + R.vac_car.fillna(0)

# ---------------- Next Gen Stats (season to date, before the week)
def ngs_asof(R, kind, cols):
    """Season-to-date NGS averages through the player's latest EARLIER week (as-of join), so a game's own volume never decides
    whether the row has a value (NGS only lists a player in weeks he met a volume minimum)."""
    x = pd.read_parquet(f"{DN}/ngs_{kind}.parquet"); x = x[(x.season_type == "REG") & (x.week > 0)].sort_values(["season", "week"]).reset_index(drop=True)
    g = x.groupby(["player_gsis_id", "season"])
    for c in cols:
        x[c + "_pre"] = g[c].transform(lambda s: s.expanding(min_periods=2).mean())       # through this week; used for LATER weeks
    x = x.rename(columns={"player_gsis_id": "pid"})[["pid", "season", "week"] + [c + "_pre" for c in cols]]
    x["wk"] = x.week.astype(float); R = R.copy(); R["wk"] = R.week.astype(float)
    out = []
    for s_, grp in R.groupby("season"):
        a = grp.sort_values("wk"); b = x[x.season == s_].sort_values("wk").drop(columns=["season", "week"])
        out.append(pd.merge_asof(a, b, on="wk", by="pid", allow_exact_matches=False))
    return pd.concat(out).drop(columns="wk")
R = ngs_asof(R, "receiving", ["avg_separation", "avg_yac_above_expectation", "avg_cushion"])
R = ngs_asof(R, "rushing", ["rush_yards_over_expected_per_att", "percent_attempts_gte_eight_defenders", "efficiency"])
R = ngs_asof(R, "passing", ["avg_time_to_throw", "aggressiveness", "completion_percentage_above_expectation", "avg_intended_air_yards"])
R["f_sep"] = np.exp(R.avg_separation_pre - R.avg_separation_pre.mean())
R["f_yacoe"] = np.exp(R.avg_yac_above_expectation_pre)
R["f_ryoe"] = np.exp(R.rush_yards_over_expected_per_att_pre)
R["f_stack"] = np.exp(R.percent_attempts_gte_eight_defenders_pre / 100)
R["f_cpoe"] = np.exp(R.completion_percentage_above_expectation_pre / 10)
R["f_ttt"] = np.exp(R.avg_time_to_throw_pre - 2.8)
R["f_iay"] = np.exp((R.avg_intended_air_yards_pre - 7.5) / 5)

# ---------------- team and opponent context from play-by-play + participation
pbp = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "season", "week", "season_type", "posteam", "defteam", "pass_oe", "qb_dropback",
                                                                     "play_type", "wp", "epa"]) for y in range(2021, 2026)])
pbp = pbp[(pbp.season_type == "REG") & pbp.play_type.isin(["pass", "run"])]
neutral = pbp[pbp.wp.between(0.2, 0.8)]
proe = neutral.groupby(["posteam", "season", "week"]).pass_oe.mean().reset_index().rename(columns={"posteam": "team"})
proe = proe.sort_values(["season", "week"]).reset_index(drop=True); proe["proe_pre"] = proe.groupby(["team", "season"]).pass_oe.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(proe[["team", "season", "week", "proe_pre"]], on=["team", "season", "week"], how="left")
R["f_proe"] = np.exp(R.proe_pre / 100)
dproe = neutral.groupby(["defteam", "season", "week"]).pass_oe.mean().reset_index().rename(columns={"defteam": "opponent_team"})
dproe = dproe.sort_values(["season", "week"]).reset_index(drop=True); dproe["dproe_pre"] = dproe.groupby(["opponent_team", "season"]).pass_oe.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(dproe[["opponent_team", "season", "week", "dproe_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_dproe"] = np.exp(R.dproe_pre / 100)
part = []
for y in range(2022, 2026):
    p = pd.read_parquet(f"{DN}/pbp_participation_{y}.parquet", columns=["nflverse_game_id", "play_id", "possession_team", "was_pressure", "defenders_in_box", "defense_man_zone_type"])
    part.append(p)
part = pd.concat(part)
pb2 = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "season", "week", "defteam", "posteam", "qb_dropback", "play_type", "season_type"]) for y in range(2022, 2026)])
pb2 = pb2[pb2.season_type == "REG"].merge(part, left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "play_id"], how="inner")
db = pb2[pb2.qb_dropback == 1]
pr = db.groupby(["defteam", "season", "week"]).was_pressure.mean().reset_index().rename(columns={"defteam": "opponent_team"}).sort_values(["season", "week"]).reset_index(drop=True)
pr["press_pre"] = pr.groupby(["opponent_team", "season"]).was_pressure.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(pr[["opponent_team", "season", "week", "press_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_press"] = np.exp(R.press_pre - pr.was_pressure.mean())
mz = db.assign(man=(db.defense_man_zone_type == "MAN_COVERAGE").astype(float)).groupby(["defteam", "season", "week"]).man.mean().reset_index().rename(columns={"defteam": "opponent_team"}).sort_values(["season", "week"]).reset_index(drop=True)
mz["man_pre"] = mz.groupby(["opponent_team", "season"]).man.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(mz[["opponent_team", "season", "week", "man_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_man_x_sep"] = np.exp((R.man_pre - 0.3) * (R.avg_separation_pre - 3.0))
rb = pb2[pb2.play_type == "run"].groupby(["defteam", "season", "week"]).defenders_in_box.mean().reset_index().rename(columns={"defteam": "opponent_team"}).sort_values(["season", "week"]).reset_index(drop=True)
rb["box_pre"] = rb.groupby(["opponent_team", "season"]).defenders_in_box.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(rb[["opponent_team", "season", "week", "box_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_box"] = np.exp(R.box_pre - 6.5)
# ---------------- FTN charting: catchable-ball rate and drops (QB accuracy for his receivers), play action
ftn = pd.concat([pd.read_parquet(f"{DN}/ftn_charting_{y}.parquet", columns=["nflverse_game_id", "nflverse_play_id", "season", "week", "is_catchable_ball", "is_drop", "is_play_action", "n_blitzers"]) for y in range(2022, 2026)])
f2 = pb2.merge(ftn.rename(columns={"nflverse_play_id": "play_id"}), left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "play_id"], how="inner", suffixes=("", "_f"))
fd = f2[f2.qb_dropback == 1]
qa = fd.groupby(["posteam", "season", "week"]).agg(catchable=("is_catchable_ball", "mean"), pa=("is_play_action", "mean")).reset_index().rename(columns={"posteam": "team"}).sort_values(["season", "week"]).reset_index(drop=True)
for c in ("catchable", "pa"):
    qa[c + "_pre"] = qa.groupby(["team", "season"])[c].transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(qa[["team", "season", "week", "catchable_pre", "pa_pre"]], on=["team", "season", "week"], how="left")
R["f_catchable"] = np.exp((R.catchable_pre - qa.catchable.mean()) * 5)
R["f_pa"] = np.exp((R.pa_pre - qa.pa.mean()) * 2)
bl = fd.groupby(["defteam", "season", "week"]).n_blitzers.apply(lambda s: (s > 0).mean()).reset_index().rename(columns={"defteam": "opponent_team", "n_blitzers": "blitz"}).sort_values(["season", "week"]).reset_index(drop=True)
bl["blitz_pre"] = bl.groupby(["opponent_team", "season"]).blitz.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(bl[["opponent_team", "season", "week", "blitz_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_blitz"] = np.exp(R.blitz_pre - bl.blitz.mean())
# ---------------- short week
g = pd.read_csv(f"{DN}/games.csv"); g = g[g.game_type == "REG"]
rest = pd.concat([g[["season", "week", "home_team", "home_rest"]].rename(columns={"home_team": "team", "home_rest": "rest"}), g[["season", "week", "away_team", "away_rest"]].rename(columns={"away_team": "team", "away_rest": "rest"})])
R = R.merge(rest, on=["season", "week", "team"], how="left")
R["f_short"] = np.exp((R.rest <= 5).astype(float))

# ---------------- batch 2: QB change, cold, indoor, divisional, prime time, opponent big plays allowed
gq = g[["season", "week", "home_team", "away_team", "home_qb_id", "away_qb_id", "temp", "roof", "div_game", "gametime", "weekday"]]
side = pd.concat([gq.rename(columns={"home_team": "team", "away_team": "opp_", "home_qb_id": "qb"}).drop(columns=["away_qb_id"]),
                  gq.rename(columns={"away_team": "team", "home_team": "opp_", "away_qb_id": "qb"}).drop(columns=["home_qb_id"])])
side = side.sort_values(["season", "week"]).reset_index(drop=True)
# the team's QB in its previous game (QB change = different starter than last game)
side["prev_qb"] = side.groupby(["team", "season"]).qb.shift()
qbr = Wp[Wp.position == "QB"].copy(); qbr["ypa"] = qbr.passing_yards / qbr.attempts.clip(lower=1)
qbr = qbr.sort_values(["season", "week"]).reset_index(drop=True)
qbr["ypa_pre"] = qbr.groupby("player_id").passing_yards.transform(lambda s: s.shift().rolling(12, min_periods=3).sum()) / qbr.groupby("player_id").attempts.transform(lambda s: s.shift().rolling(12, min_periods=3).sum())
last_ypa = qbr.groupby("player_id").ypa_pre.last()
side = side.merge(qbr[["player_id", "season", "week", "ypa_pre"]].rename(columns={"player_id": "qb", "ypa_pre": "qb_ypa"}), on=["qb", "season", "week"], how="left")
side = side.merge(qbr[["player_id", "season", "week", "ypa_pre"]].rename(columns={"player_id": "prev_qb", "ypa_pre": "prev_qb_ypa"}), on=["prev_qb", "season", "week"], how="left")
side["qb_change"] = ((side.qb != side.prev_qb) & side.prev_qb.notna()).astype(float)
side["prime"] = (side.gametime.astype(str) >= "19:00").astype(float)
R = R.merge(side[["season", "week", "team", "qb_change", "temp", "roof", "div_game", "prime"]], on=["season", "week", "team"], how="left")
R["f_qbchg"] = np.exp(R.qb_change.fillna(0))
R["f_cold"] = np.exp(((R.temp < 35) & R.roof.isin(["outdoors", "open"])).astype(float))
R["f_indoor"] = np.exp(R.roof.isin(["dome", "closed"]).astype(float))
R["f_div"] = np.exp(R.div_game.fillna(0).astype(float))
R["f_prime"] = np.exp(R.prime.fillna(0))
big = pbp.copy() if False else None
pbx = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "defteam", "play_type", "yards_gained", "qb_dropback"]) for y in range(2021, 2026)])
pbx = pbx[(pbx.season_type == "REG") & (pbx.qb_dropback == 1)]
ex = pbx.assign(big=(pbx.yards_gained >= 20).astype(float)).groupby(["defteam", "season", "week"]).big.mean().reset_index().rename(columns={"defteam": "opponent_team"})
ex = ex.sort_values(["season", "week"]).reset_index(drop=True)
ex["big_pre"] = ex.groupby(["opponent_team", "season"]).big.transform(lambda s: s.shift().expanding(min_periods=3).mean())
R = R.merge(ex[["opponent_team", "season", "week", "big_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_bigplay"] = np.exp((R.big_pre - ex.big.mean()) * 10)


# ---------------- pressure proxy available every season (play-by-play QB hits + sacks per dropback)
php = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "defteam", "qb_dropback", "qb_hit", "sack"]) for y in range(2021, 2026)])
php = php[(php.season_type == "REG") & (php.qb_dropback == 1)]
hp = php.assign(h=((php.qb_hit == 1) | (php.sack == 1)).astype(float)).groupby(["defteam", "season", "week"]).h.mean().reset_index().rename(columns={"defteam": "opponent_team"})
hp = hp.sort_values(["season", "week"]).reset_index(drop=True)
hp["hit_pre"] = hp.groupby(["opponent_team", "season"]).h.transform(lambda s: s.shift().expanding(min_periods=2).mean())
R = R.merge(hp[["opponent_team", "season", "week", "hit_pre"]], on=["opponent_team", "season", "week"], how="left")
R["f_hits"] = np.exp(R.hit_pre - hp.h.mean())

# ---------------- batch 4: opponent EPA allowed (pass per dropback, rush per carry); receiver drop rate (FTN)
pe = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "defteam", "qb_dropback", "play_type", "epa"]) for y in range(2021, 2026)])
pe = pe[(pe.season_type == "REG") & pe.epa.notna() & pe.play_type.isin(["pass", "run"])]
for kind, m, col in (("pass", pe.qb_dropback == 1, "pepa"), ("run", (pe.qb_dropback != 1) & (pe.play_type == "run"), "repa")):
    t = pe[m].groupby(["defteam", "season", "week"]).epa.agg(["sum", "size"]).reset_index().rename(columns={"defteam": "opponent_team"})
    t = t.sort_values(["season", "week"]).reset_index(drop=True)
    gg = t.groupby(["opponent_team", "season"])
    t[col] = (gg["sum"].transform(lambda s: s.shift().expanding().sum()) + 0) / gg["size"].transform(lambda s: s.shift().expanding().sum())
    t.loc[gg.cumcount() < 2, col] = np.nan
    R = R.merge(t[["opponent_team", "season", "week", col]], on=["opponent_team", "season", "week"], how="left")
R["f_pepa"] = np.exp(R.pepa * 2); R["f_repa"] = np.exp(R.repa * 2)
dr = f2[(f2.qb_dropback == 1)].merge(pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "receiver_player_id"]) for y in range(2022, 2026)]), on=["game_id", "play_id"], how="left")
dr = dr[dr.receiver_player_id.notna()].groupby(["receiver_player_id", "season", "week"]).agg(drops=("is_drop", "sum"), tg=("is_drop", "size")).reset_index()
dr = dr.sort_values(["season", "week"]).reset_index(drop=True)
g4 = dr.groupby(["receiver_player_id", "season"])
dr["drop_pre"] = (g4.drops.transform(lambda s: s.shift().expanding().sum()) + 2) / (g4.tg.transform(lambda s: s.shift().expanding().sum()) + 40)
R = R.merge(dr[["receiver_player_id", "season", "week", "drop_pre"]].rename(columns={"receiver_player_id": "pid"}), on=["pid", "season", "week"], how="left")
R["f_drop"] = np.exp((R.drop_pre - 0.05) * 10)

# ---------------- batch 6: more FTN charting tendencies (all available for the current season)
ftn6 = pd.concat([pd.read_parquet(f"{DN}/ftn_charting_{y}.parquet", columns=["nflverse_game_id", "nflverse_play_id", "is_motion", "is_screen_pass", "is_no_huddle",
                                                                           "is_qb_out_of_pocket", "is_rpo", "n_pass_rushers"]) for y in range(2022, 2026)])
j6 = pb2[["game_id", "play_id", "season", "week", "posteam", "defteam", "qb_dropback", "play_type"]].merge(ftn6.rename(columns={"nflverse_play_id": "play_id"}),
                                                                                                         left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "play_id"], how="inner")
def tend(df, by, col, name, filt=None):
    x = df if filt is None else df[filt(df)]
    t = x.groupby([by, "season", "week"])[col].mean().reset_index().sort_values(["season", "week"]).reset_index(drop=True)
    t[name] = t.groupby([by, "season"])[col].transform(lambda s: s.shift().expanding(min_periods=2).mean())
    return t[[by, "season", "week", name]], t[col].mean()
for col, name, by, filt in [("is_motion", "motion_pre", "posteam", None), ("is_screen_pass", "screen_pre", "posteam", lambda d: d.qb_dropback == 1),
                            ("is_no_huddle", "nohuddle_pre", "posteam", None), ("is_qb_out_of_pocket", "oop_pre", "posteam", lambda d: d.qb_dropback == 1),
                            ("is_rpo", "rpo_pre", "posteam", None), ("n_pass_rushers", "rushers_pre", "defteam", lambda d: d.qb_dropback == 1)]:
    t, mean_ = tend(j6, by, col, name, filt)
    key = "team" if by == "posteam" else "opponent_team"
    R = R.merge(t.rename(columns={by: key}), on=[key, "season", "week"], how="left")
    R["f_" + name] = np.exp((R[name] - mean_) * (1 if name == "rushers_pre" else 5))

# ---------------- batch 7: receiver-level FTN charting (catchable, contested, created receptions per target, so far this season)
ftn7 = pd.concat([pd.read_parquet(f"{DN}/ftn_charting_{y}.parquet", columns=["nflverse_game_id", "nflverse_play_id", "is_catchable_ball", "is_contested_ball", "is_created_reception"]) for y in range(2022, 2026)])
rc = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "season", "week", "season_type", "receiver_player_id"]) for y in range(2022, 2026)])
rc = rc[(rc.season_type == "REG") & rc.receiver_player_id.notna()].merge(ftn7.rename(columns={"nflverse_play_id": "play_id"}), left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "play_id"], how="inner")
rc = rc.groupby(["receiver_player_id", "season", "week"]).agg(n=("play_id", "size"), catchable=("is_catchable_ball", "sum"), contested=("is_contested_ball", "sum"), created=("is_created_reception", "sum")).reset_index()
rc = rc.sort_values(["season", "week"]).reset_index(drop=True); g7 = rc.groupby(["receiver_player_id", "season"])
cum = lambda c: g7[c].transform(lambda s: s.shift().expanding().sum())
for c, prior in (("catchable", 0.78), ("contested", 0.12), ("created", 0.04)):
    rc[c + "_rate"] = (cum(c) + 30 * prior) / (cum("n") + 30)
R = R.merge(rc[["receiver_player_id", "season", "week", "catchable_rate", "contested_rate", "created_rate"]].rename(columns={"receiver_player_id": "pid"}), on=["pid", "season", "week"], how="left")
R["f_catchable_wr"] = np.exp((R.catchable_rate - 0.78) * 10); R["f_contested"] = np.exp((R.contested_rate - 0.12) * 10); R["f_created"] = np.exp((R.created_rate - 0.04) * 10)

# ---------------- batch 3: injury report counts (players listed Out) and the QB's vacated targets
INJ = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "team", "week", "position", "report_status"]) for y in range(2021, 2026)])
INJ = INJ[(INJ.game_type == "REG") & (INJ.report_status == "Out")]
def cnt(pos_set, name):
    c = INJ[INJ.position.isin(pos_set)].groupby(["season", "week", "team"]).size().rename(name).reset_index()
    return c
R = R.merge(cnt({"CB", "S", "DB", "FS", "SS"}, "db_out").rename(columns={"team": "opponent_team"}), on=["season", "week", "opponent_team"], how="left")
R = R.merge(cnt({"DE", "DT", "OLB", "DL", "EDGE", "NT"}, "dl_out").rename(columns={"team": "opponent_team"}), on=["season", "week", "opponent_team"], how="left")
R = R.merge(cnt({"T", "G", "C", "OT", "OG", "OL"}, "ol_out"), on=["season", "week", "team"], how="left")
for c in ("db_out", "dl_out", "ol_out"):
    R[c] = R[c].fillna(0)
R["f_db_out"] = np.exp(R.db_out); R["f_dl_out"] = np.exp(R.dl_out); R["f_ol_out"] = np.exp(R.ol_out)


def p_over(q, L, s):
    return 1 - np.interp(L, np.asarray(q) * s, QS, left=0.0, right=1.0)

def run(name, mks, col):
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
            from scipy.optimize import minimize_scalar      # refine: small effects (a few % per injured player) need a finer step
            rf = minimize_scalar(loss, bounds=(best[0] - 0.12, best[0] + 0.12), method="bounded", options=dict(xatol=1e-3))
            if rf.fun < best[1]:
                best = (float(rf.x), float(rf.fun))
            p0 = np.array([p_over(q, L, 1.0) for q, L in zip(te.q, te.line)]); p1 = np.array([p_over(q, L, f ** best[0]) for q, L, f in zip(te.q, te.line, te[col])])
            gains.append((round(1e4 * (np.mean((p0 - yte) ** 2) - np.mean((p1 - yte) ** 2)), 2), round(best[0], 3), len(te)))
        out.append(dict(idea=name, market=mk, gain_a=gains[0][0], gain_b=gains[1][0], b_a=gains[0][1], b_b=gains[1][1], n=gains[0][2] + gains[1][2],
                        passes=bool(min(gains[0][0], gains[1][0]) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1]) and abs(gains[0][1]) > 0.002)))
    return out

ideas = [
    ("Air-yards share vs target share (WOPR)", ["recyd", "rec"], "f_wopr"),
    ("Target-share trend (last 3 vs season)", ["recyd", "rec"], "f_trend_tsh"),
    ("Snap-share trend (last 2 vs season)", ["recyd", "rec", "rushyd"], "f_snap"),
    ("Vacated targets (teammates out)", ["recyd", "rec"], "f_vac"),
    ("Depth of target (aDOT) vs position", ["recyd"], "f_adot"),
    ("NGS separation", ["recyd", "rec"], "f_sep"),
    ("NGS yards after catch over expected", ["recyd"], "f_yacoe"),
    ("NGS rush yards over expected", ["rushyd"], "f_ryoe"),
    ("NGS stacked boxes faced (8+)", ["rushyd"], "f_stack"),
    ("NGS completion % over expected", ["passyd"], "f_cpoe"),
    ("NGS time to throw", ["passyd"], "f_ttt"),
    ("NGS intended air yards", ["passyd"], "f_iay"),
    ("Team pass rate over expected (neutral)", ["passyd", "recyd", "rec"], "f_proe"),
    ("Opponent pass rate over expected faced (funnel)", ["passyd", "recyd", "rushyd"], "f_dproe"),
    ("Opponent pressure rate", ["passyd", "recyd"], "f_press"),
    ("Opponent man coverage x receiver separation", ["recyd"], "f_man_x_sep"),
    ("Opponent defenders in the box (run D)", ["rushyd"], "f_box"),
    ("QB catchable-ball rate (FTN)", ["recyd", "rec", "passyd"], "f_catchable"),
    ("Team play-action rate (FTN)", ["passyd", "recyd"], "f_pa"),
    ("Opponent blitz rate (FTN)", ["passyd"], "f_blitz"),
    ("Short week (5 or fewer days rest)", ["passyd", "recyd", "rushyd"], "f_short"),
    ("Hot hand: last 3 vs season (receiving)", ["recyd"], "f_hot_rec"),
    ("Hot hand: last 3 vs season (rushing)", ["rushyd"], "f_hot_rush"),
    ("Hot hand: last 3 vs season (passing)", ["passyd"], "f_hot_pass"),
]
if len(sys.argv) > 1 and sys.argv[1] == "batch7":
    ideas = [("Receiver's catchable-target rate (FTN)", ["rec", "recyd"], "f_catchable_wr"), ("Receiver's contested-target rate (FTN)", ["rec", "recyd"], "f_contested"),
             ("Receiver's created-reception rate (FTN)", ["rec", "recyd"], "f_created")]
if len(sys.argv) > 1 and sys.argv[1] == "batch6":
    ideas = [("Team pre-snap motion rate (FTN)", ["recyd", "rec", "passyd"], "f_motion_pre"), ("Team screen rate (FTN)", ["rec", "recyd"], "f_screen_pre"),
             ("Team no-huddle rate (FTN)", ["passyd", "recyd", "rushyd"], "f_nohuddle_pre"), ("Team QB out-of-pocket rate (FTN)", ["passyd", "rushyd"], "f_oop_pre"),
             ("Team RPO rate (FTN)", ["rushyd", "passyd"], "f_rpo_pre"), ("Opponent pass rushers per dropback (FTN)", ["passyd", "recyd"], "f_rushers_pre"),
             ("Opponent blitz rate on receivers (FTN)", ["recyd", "rec"], "f_blitz")]
if len(sys.argv) > 1 and sys.argv[1] == "batch5":
    ideas = [("Vacated carries (backfield teammates out)", ["rushyd"], "f_vac_car")]
if len(sys.argv) > 1 and sys.argv[1] == "batch4":
    ideas = [("Opponent pass EPA allowed per dropback", ["passyd", "recyd", "rec"], "f_pepa"), ("Opponent rush EPA allowed per carry", ["rushyd"], "f_repa"),
             ("Receiver drop rate so far (FTN)", ["rec", "recyd"], "f_drop")]
if len(sys.argv) > 1 and sys.argv[1] == "proxy":
    ideas = [("Opponent pressure, play-by-play proxy (QB hits + sacks)", ["passyd"], "f_hits")]
if len(sys.argv) > 1 and sys.argv[1] == "batch3":
    ideas = [("Opponent defensive backs out (injury report)", ["passyd", "recyd", "rec"], "f_db_out"),
             ("Opponent pass rushers out (injury report)", ["passyd"], "f_dl_out"),
             ("Own offensive linemen out (injury report)", ["passyd", "rushyd"], "f_ol_out"),
             ("QB's top targets out (vacated targets)", ["passyd"], "f_vac")]
if len(sys.argv) > 1 and sys.argv[1] == "batch2":
    ideas = [("QB change (new starter vs last game)", ["passyd", "recyd", "rec"], "f_qbchg"), ("Cold (under 35F, outdoors)", ["passyd", "recyd", "rushyd"], "f_cold"),
             ("Indoor game", ["passyd", "recyd"], "f_indoor"), ("Divisional game", ["passyd", "recyd", "rushyd"], "f_div"),
             ("Prime time (7 PM+ kickoff)", ["passyd", "recyd", "rushyd"], "f_prime"), ("Opponent big pass plays allowed (20+)", ["passyd", "recyd"], "f_bigplay")]
res = []
if __name__ == "features_only":
    ideas = []
tag = sys.argv[1] if len(sys.argv) > 1 else "batch1"
for i in ideas:
    r = run(*i); res += r
    for z in r: print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea']:48} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  strength {z['b_a']:+.3f} / {z['b_b']:+.3f}  n={z['n']}", flush=True)
if ideas:
    json.dump(res, open(f"research/nfl_results_{tag}.json", "w"), indent=1, default=str)
