"""A1 (Q11): what is still unknown after the final (Friday) injury report?

For every player on a final weekly injury report (nflverse injuries, 2021-2025 regular season), did he play
(any offensive, defensive or special-teams snap in PFR snap counts for that team-week)?
Grouped by final report status, and for fantasy-relevant offensive positions (QB, RB, WR, TE).

This measures the information that only arrives at inactives (90 min before kickoff) or later, i.e. the cost
of acting on the Friday report. Point-in-time note: nflverse injuries refresh once a day at 07:00 UTC, so the
final Friday report is in the system by Saturday ~3 AM ET; Sunday inactives never reach nflverse before kickoff.

Join: injuries.gsis_id -> players.pfr_id -> snap_counts.pfr_player_id, same season/week/team.
Caveat: a player who dressed but took zero snaps counts as 'did not play' (no snap row).
Output: research/backtests/A1_injury_timing.json
"""
import json
import pathlib

import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / "data" / "nfl"
OUT = pathlib.Path(__file__).with_suffix(".json")

players = pd.read_parquet(D / "players.parquet", columns=["gsis_id", "pfr_id"]).dropna()
players = players.drop_duplicates("gsis_id")

rows = []
for season in range(2021, 2026):
    inj = pd.read_parquet(D / f"injuries_{season}.parquet",
                          columns=["season", "game_type", "team", "week", "gsis_id", "position", "report_status",
                                   "practice_status"])
    inj = inj[inj.game_type == "REG"].copy()
    snaps = pd.read_parquet(D / f"snap_counts_{season}.parquet",
                            columns=["season", "game_type", "week", "pfr_player_id", "team", "offense_snaps",
                                     "defense_snaps", "st_snaps"])
    snaps = snaps[snaps.game_type == "REG"]
    snaps = snaps.assign(tot=snaps[["offense_snaps", "defense_snaps", "st_snaps"]].fillna(0).sum(axis=1))
    played = snaps[snaps.tot > 0][["season", "week", "pfr_player_id"]].drop_duplicates()
    played["played"] = 1
    # team-weeks that actually have snap data (skip byes / missing games)
    tw = snaps[["season", "week", "team"]].drop_duplicates()
    inj = inj.merge(players, on="gsis_id", how="inner")
    inj = inj.merge(tw, on=["season", "week", "team"], how="inner")
    inj = inj.merge(played, left_on=["season", "week", "pfr_id"], right_on=["season", "week", "pfr_player_id"],
                    how="left")
    inj["played"] = inj["played"].fillna(0).astype(int)
    rows.append(inj[["season", "week", "team", "position", "report_status", "practice_status", "played"]])

df = pd.concat(rows, ignore_index=True)
df["report_status"] = df["report_status"].fillna("(none)")
skill = df[df.position.isin(["QB", "RB", "WR", "TE"])]


def table(x):
    g = x.groupby("report_status")["played"].agg(["size", "mean"]).rename(columns={"size": "n", "mean": "played_rate"})
    return {k: {"n": int(v.n), "played_rate": round(float(v.played_rate), 3)} for k, v in g.iterrows()}


def by_season(x, status):
    y = x[x.report_status == status]
    g = y.groupby("season")["played"].agg(["size", "mean"])
    return {int(k): {"n": int(v["size"]), "played_rate": round(float(v["mean"]), 3)} for k, v in g.iterrows()}


# Questionable players by Friday practice status (DNP / Limited / Full) - how much the practice label adds
q = skill[skill.report_status == "Questionable"].copy()
q["practice_status"] = q["practice_status"].fillna("(none)")
qp = q.groupby("practice_status")["played"].agg(["size", "mean"])
q_practice = {k: {"n": int(v["size"]), "played_rate": round(float(v["mean"]), 3)} for k, v in qp.iterrows() if v["size"] >= 30}

res = {
    "seasons": "2021-2025 regular season",
    "all_positions": table(df),
    "qb_rb_wr_te": table(skill),
    "qb_rb_wr_te_questionable_by_season": by_season(skill, "Questionable"),
    "qb_rb_wr_te_questionable_by_last_practice_status": q_practice,
    "note": "played = any snap (off/def/st) in PFR snap counts for that week; zero-snap actives count as not played",
}
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
