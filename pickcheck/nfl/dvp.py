"""NFL defense vs position (WR / TE / RB): what each defense allows to each position, relative to what it allows overall.
Walk-forward by week: a defense's numbers before week W use only earlier weeks (this season + last season at half weight),
shrunk toward the league rate for that position. The yardage engine already applies each defense's overall yards per
target; these ratios say whether a defense leaks more (or less) to one position than its overall number suggests."""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import path
from . import data as ND

POS = ["WR", "TE", "RB"]
K_T = 60.0      # targets of prior


EXTRA = ["receiving_air_yards", "receiving_yards_after_catch", "air_yards_share", "wopr", "target_share", "completions", "attempts", "passing_yards",
         "passing_air_yards", "passing_cpoe", "sacks_suffered"]


def weekly(seasons):
    out = []
    for y in seasons:
        p = path("nfl", f"stats_player_week_{y}.parquet")
        if not p.exists():
            ND.download(f"{ND.BASE}/stats_player/stats_player_week_{y}.parquet", p, 12.0 if y >= ND.current_season() else None)
        out.append(pd.read_parquet(p, columns=["player_id", "player_display_name", "position", "season", "week", "season_type", "team", "opponent_team",
                                               "targets", "receptions", "receiving_yards", "carries", "rushing_yards"] + EXTRA))
    W = pd.concat(out, ignore_index=True)
    W = W[W.season_type == "REG"].copy()
    W["position"] = W.position.replace({"FB": "RB"})
    return W


def walk(W):
    """Per (season, week, defteam, pos): pre-week ratios (position rate vs the defense's overall rate)."""
    a = W[W.position.isin(POS)].groupby(["season", "week", "opponent_team", "position"])[["targets", "receptions", "receiving_yards"]].sum().reset_index()
    a = a.rename(columns={"opponent_team": "defteam", "position": "pos"})
    allp = a.groupby(["season", "week", "defteam"])[["targets", "receptions", "receiving_yards"]].sum().reset_index()
    weeks = sorted(set(zip(a.season, a.week)))
    rows = []
    for (s, w) in weeks:
        h = a[((a.season == s) & (a.week < w)) | (a.season == s - 1)]
        ha = allp[((allp.season == s) & (allp.week < w)) | (allp.season == s - 1)]
        if h.empty:
            continue
        wt = np.where(h.season == s, 1.0, 0.5); wta = np.where(ha.season == s, 1.0, 0.5)
        h = h.assign(t=h.targets * wt, r=h.receptions * wt, y=h.receiving_yards * wt)
        ha = ha.assign(t=ha.targets * wta, r=ha.receptions * wta, y=ha.receiving_yards * wta)
        d = h.groupby(["defteam", "pos"])[["t", "r", "y"]].sum()
        da = ha.groupby("defteam")[["t", "r", "y"]].sum()
        lg = h.groupby("pos")[["t", "r", "y"]].sum(); lga = ha[["t", "r", "y"]].sum()
        for (dt, pos), v in d.iterrows():
            L = lg.loc[pos]; A = da.loc[dt]
            share_lg = L.t / lga.t
            share = (v.t + K_T * share_lg) / (A.t + K_T)                          # share of this defense's targets that go to the position
            ypt_pos = (v.y + K_T * L.y / L.t) / (v.t + K_T); ypt_all = (A.y + K_T * lga.y / lga.t) / (A.t + K_T)
            cr_pos = (v.r + K_T * L.r / L.t) / (v.t + K_T); cr_all = (A.r + K_T * lga.r / lga.t) / (A.t + K_T)
            rel_ypt = (ypt_pos / (L.y / L.t)) / (ypt_all / (lga.y / lga.t))
            rel_cr = (cr_pos / (L.r / L.t)) / (cr_all / (lga.r / lga.t))
            rows.append(dict(season=s, week=w, defteam=dt, pos=pos, share=share / share_lg, rel_ypt=rel_ypt, rel_cr=rel_cr,
                             ratio_yds=(share / share_lg) * rel_ypt, ratio_rec=(share / share_lg) * rel_cr,
                             ypg_pos=v.y / max(h[(h.defteam == dt) & (h.pos == pos)].shape[0], 1)))
    return pd.DataFrame(rows)
