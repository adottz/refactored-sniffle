"""Situational splits for the write-up: with/without teammates, opponent defense tier, rest, home/away.

    python -m pickcheck.splits --sport nba --player "Cedric Coward" --stat pts --line 19.5 --without "Ty Jerome"
    python -m pickcheck.splits --sport nba --player "Jalen Brunson" --stat pra --line 38.5
    python -m pickcheck.splits --sport nfl --player "DK Metcalf" --stat rec_yds --line 45.5 --without "Aaron Rodgers"

With/without: the player's games on his CURRENT team (this season and last), split by whether the listed teammates
played. "Without" means every listed teammate missed the game while on the team. Shows minutes/snaps, usage (shots or
targets), the stat, and how often it cleared the line. Everything here is knowable before a game once the injury report
is out, so it's fair to use; but samples are small, so it's context for the write-up, not an input to the verdict
(the model's own tested adjustments already account for missing teammates' minutes, usage and targets).
"""
from __future__ import annotations

import argparse

import numpy as np
import pandas as pd

from .findname import best_match

NBA_COMBOS = {"pra": ("pts", "reb", "ast"), "pr": ("pts", "reb"), "pa": ("pts", "ast"), "ra": ("reb", "ast")}
NFL_COL = {"pass_yds": "passing_yards", "pass_att": "attempts", "completions": "completions", "rush_yds": "rushing_yards",
           "rush_att": "carries", "rec_yds": "receiving_yards", "rec": "receptions", "targets": "targets"}


def _best(names, q):
    """Index of the row whose name is this player (strict: a shared first or last name alone never matches)."""
    return best_match(q, names)


def _rate(x, line):
    if line is None or not len(x):
        return ""
    return f"{int((x > line).sum())}/{len(x)}"


# ---------------------------------------------------------------- NBA

def nba_splits(player, stat, line=None, without=()):
    from .nba import data as D
    y = D.season_label()
    d = D.player_box([y - 1, y])
    tb = D.team_box([y - 1, y])
    for k, parts in NBA_COMBOS.items():
        d[k] = sum(d[p] for p in parts)
    cur = d[d.played].sort_values("date")
    i = _best(cur.athlete_display_name, player)
    if i is None:
        return f"{player}: not found in this season's or last season's box scores"
    me = cur.loc[i]
    pid, team, name = me.pid, cur[cur.pid == me.pid].team.iloc[-1], me.athlete_display_name
    mine = d[(d.pid == pid) & (d.team == team) & d.played].copy()
    mine["fga36"] = np.where(mine["min"] > 0, mine.field_goals_attempted * 36 / mine["min"], np.nan)
    team_dates = set(d[d.team == team].date)
    L = [f"SPLITS  {name} ({team}) — {stat}" + (f", line {line:g}" if line is not None else "") +
         f"   [{len(mine)} games on {team}, this season and last]"]

    def row(lbl, x):
        if not len(x):
            return f"  {lbl:<26}    0"
        return (f"  {lbl:<26} {len(x):4d}  {x['min'].mean():5.1f}  {x[stat].mean():6.1f}  {x[stat].median():6.1f}  "
                f"{x.fga36.mean():5.1f}   {_rate(x[stat], line)}")
    hdr = f"  {'':<26} {'games':>4}  {'min':>5}  {'avg':>6}  {'median':>6}  {'FGA/36':>5}   {'over' if line is not None else ''}"

    if without:
        mates = []
        for w in without:
            j = _best(d[d.team == team].athlete_display_name, w)
            if j is None:
                L.append(f"  (teammate '{w}' not found on {team})")
                continue
            mates.append(d.loc[j].pid)
        if mates:
            names = [d[d.pid == m].athlete_display_name.iloc[0] for m in mates]
            played = {m: set(d[(d.pid == m) & (d.team == team) & d.played].date) for m in mates}
            tenure = {}
            for m in mates:
                rows_m = d[(d.pid == m) & (d.team == team)]
                lo, hi = rows_m.date.min(), rows_m.date.max()
                if d[d.pid == m].sort_values("date").team.iloc[-1] == team:
                    hi = max(team_dates)                     # still on the team: absences up to today count
                tenure[m] = (lo, hi)
            in_all = mine[mine.date.map(lambda t: all(tenure[m][0] <= t <= tenure[m][1] for m in mates))]
            with_all = in_all[in_all.date.map(lambda t: all(t in played[m] for m in mates))]
            without_all = in_all[in_all.date.map(lambda t: all(t not in played[m] for m in mates))]
            L.append(f"WITH / WITHOUT {', '.join(names)}")
            L.append(hdr)
            L.append(row("with " + ("all" if len(mates) > 1 else names[0].split()[-1]), with_all))
            L.append(row("without " + ("all" if len(mates) > 1 else names[0].split()[-1]), without_all))
            if len(without_all) < 5:
                L.append(f"  only {len(without_all)} games without: read as a hint, not a rate")

    # opponent defense tier: points allowed per game before each game (season to date), ranked
    t = tb[tb.season_type.isin([2, 3])][["game_date", "team_abbreviation", "opponent_team_score", "season"]].copy()
    t.columns = ["date", "opp", "allowed", "season"]
    t["date"] = pd.to_datetime(t.date)
    t = t.sort_values("date")
    t["allowed_to_date"] = t.groupby(["opp", "season"]).allowed.transform(lambda s: s.shift(1).expanding(5).mean())
    t = t.dropna(subset=["allowed_to_date"])
    m = mine.merge(t[["date", "opp", "allowed_to_date"]], on=["date", "opp"], how="left")
    if m.allowed_to_date.notna().sum() >= 8:
        cuts = m.groupby("season").allowed_to_date.transform(lambda s: s.rank(pct=True))
        L.append("OPPONENT DEFENSE (points allowed per game before each game; thirds of this player's opponents)")
        L.append(hdr)
        L.append(row("vs tougher third", m[cuts <= 1 / 3]))
        L.append(row("vs middle third", m[(cuts > 1 / 3) & (cuts <= 2 / 3)]))
        L.append(row("vs softer third", m[cuts > 2 / 3]))
    # rest and venue
    gd = sorted(team_dates)
    prev = {gd[k]: gd[k - 1] for k in range(1, len(gd))}
    mine["rest"] = mine.date.map(lambda x: (x - prev[x]).days - 1 if x in prev else np.nan)
    L.append("REST AND VENUE")
    L.append(hdr)
    L.append(row("back-to-back", mine[mine.rest == 0]))
    L.append(row("1 day off", mine[mine.rest == 1]))
    L.append(row("2+ days off", mine[mine.rest >= 2]))
    L.append(row("home", mine[mine.home == 1]))
    L.append(row("away", mine[mine.home == 0]))
    last = mine.sort_values("date")
    L.append(row("last 10", last.tail(10)))
    L.append(row(f"this season ({y - 1}-{str(y)[2:]})", mine[mine.season == y]))
    L.append("Context only: small samples; not inputs to the verdict unless listed under the model's tested adjustments.")
    return "\n".join(L)


# ---------------------------------------------------------------- NFL

def nfl_splits(player, stat, line=None, without=()):
    from .nfl import data as ND
    from .nfl import yards as Y
    from .nfl.props import DATA
    S = ND.current_season()
    W = []
    for yy in (S - 1, S):
        f = f"{DATA}/stats_player_week_{yy}.parquet"
        Y.fetch(f, f"{Y.BASE}/stats_player/stats_player_week_{yy}.parquet")
        W.append(pd.read_parquet(f))
    w = pd.concat(W, ignore_index=True)
    w = w[w.season_type.isin(["REG", "POST"])].copy()
    w["key"] = w.season * 100 + w.week
    col = NFL_COL.get(stat, stat)
    cur = w.dropna(subset=["player_display_name"]).sort_values("key")
    i = _best(cur.player_display_name, player)
    if i is None:
        return f"{player}: not found in this season's or last season's weekly stats"
    me = cur.loc[i]
    pid = me.player_id
    team = cur[cur.player_id == pid].team.iloc[-1]
    mine = w[(w.player_id == pid) & (w.team == team)].copy()
    tt = w[w.team == team].groupby("key").targets.sum()
    mine["tshare"] = mine.key.map(tt).pipe(lambda s: mine.targets / s.replace(0, np.nan))
    L = [f"SPLITS  {me.player_display_name} ({team}, {me.position}) — {stat}" + (f", line {line:g}" if line is not None else "") +
         f"   [{len(mine)} games on {team}, this season and last]"]
    hdr = f"  {'':<26} {'games':>4}  {'targets':>7}  {'share':>5}  {'carries':>7}  {'avg':>6}  {'median':>6}   {'over' if line is not None else ''}"

    def row(lbl, x):
        if not len(x):
            return f"  {lbl:<26}    0"
        return (f"  {lbl:<26} {len(x):4d}  {x.targets.mean():7.1f}  {x.tshare.mean():5.0%}  {x.carries.mean():7.1f}  "
                f"{x[col].mean():6.1f}  {x[col].median():6.1f}   {_rate(x[col], line)}")
    team_keys = sorted(w[w.team == team].key.unique())
    if without:
        mates, names = [], []
        for nm in without:
            j = _best(w[w.team == team].player_display_name.fillna(""), nm)
            if j is None:
                L.append(f"  (teammate '{nm}' not found on {team})")
                continue
            mates.append(w.loc[j].player_id); names.append(w.loc[j].player_display_name)
        if mates:
            played = {m: set(w[(w.player_id == m) & (w.team == team)].key) for m in mates}
            tenure = {}
            for m in mates:
                ks = sorted(played[m])
                hi = max(team_keys) if w[w.player_id == m].sort_values("key").team.iloc[-1] == team else ks[-1]
                tenure[m] = (ks[0], hi)
            in_all = mine[mine.key.map(lambda k: all(tenure[m][0] <= k <= tenure[m][1] for m in mates))]
            L.append(f"WITH / WITHOUT {', '.join(names)}  (absent = no stat line that week; for a QB that means he didn't play)")
            L.append(hdr)
            L.append(row("with", in_all[in_all.key.map(lambda k: all(k in played[m] for m in mates))]))
            wo = in_all[in_all.key.map(lambda k: all(k not in played[m] for m in mates))]
            L.append(row("without", wo))
            if len(wo) < 4:
                L.append(f"  only {len(wo)} games without: read as a hint, not a rate")
    L.append("RECENT AND SEASON")
    L.append(hdr)
    L.append(row("last 4", mine.sort_values("key").tail(4)))
    L.append(row(f"this season ({S})", mine[mine.season == S]))
    L.append(row(f"last season ({S - 1})", mine[mine.season == S - 1]))
    L.append("Context only: small samples; not inputs to the verdict unless listed under the model's tested adjustments.")
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", choices=["nba", "nfl"], required=True)
    ap.add_argument("--player", required=True)
    ap.add_argument("--stat", required=True, help="NBA: pts reb ast fg3 stl blk tov pra pr pa ra; NFL: pass_yds rush_yds rec_yds rec targets pass_att rush_att")
    ap.add_argument("--line", type=float)
    ap.add_argument("--without", help='teammates, comma-separated: "Ty Jerome, Zach Edey"')
    a = ap.parse_args(argv)
    wo = [x.strip() for x in a.without.split(",")] if a.without else []
    print((nba_splits if a.sport == "nba" else nfl_splits)(a.player, a.stat, a.line, wo))


if __name__ == "__main__":
    main()
