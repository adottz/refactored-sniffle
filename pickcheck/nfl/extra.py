"""NFL prop features that survived the joint out-of-sample test (research/nfl_tests.py, research/nfl_joint.py):
  receiving yards / receptions: snap-share trend (last 2 games vs season), vacated targets (regulars out this week)
  rushing yards:                snap-share trend, vacated carries (backs with 20%+ of carries out)
  passing yards:                opponent blitz rate, team play-action rate, QB change (new starter vs last game), team no-huddle rate
Each scales the yardage engine's simulated distribution by feature^strength, strengths in calibration/nfl_extra.json."""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import download, is_out, load_cal, path
from . import data as ND


QBQ = dict(prior=-0.10, k=150.0, decay=0.92, past=0.6)      # fixed before testing (research/backtests/P3_qb_quality.py)
QBVOL_K = 2.0                                                # fixed before testing (research/backtests/P3_qb_volume.py)
_QB = {}


def _starter(gm, side, team):
    """The game's listed starter, replaced by a --qb news override for this team when one is set."""
    from ..common import OVERRIDES, norm_name
    nm = (OVERRIDES.get("qb") or {}).get(team)
    if nm:
        pl = pd.read_parquet(path("nfl", "players.parquet"), columns=["gsis_id", "display_name", "position"])
        hit = pl[(pl.position == "QB") & (pl.display_name.map(norm_name) == norm_name(nm))]
        if len(hit):
            return hit.gsis_id.iloc[-1], hit.display_name.iloc[-1]
    return gm[f"{side}_qb_id"], gm[f"{side}_qb_name"]


def _qbq(qb, S, Wk):
    """Shrunk EPA per dropback for a QB using every dropback before week Wk of season S (last two seasons at 0.6^k)."""
    if (S, Wk) not in _QB:
        rows = []
        for y in (S - 2, S - 1, S):
            try:
                d = pd.read_parquet(path("nfl", f"pbp_{y}.parquet"), columns=["season", "week", "season_type", "qb_dropback", "passer_id", "qb_epa"])
            except Exception:
                continue
            d = d[(d.qb_dropback == 1) & d.passer_id.notna() & d.qb_epa.notna()]
            d = d[(d.season < S) | ((d.season_type == "REG") & (d.week < Wk))]
            d = d.assign(w=QBQ["past"] ** (S - d.season))
            rows.append(d.assign(e=d.qb_epa * d.w)[["passer_id", "e", "w"]])
        x = pd.concat(rows).groupby("passer_id")[["e", "w"]].sum()
        _QB[(S, Wk)] = x
    x = _QB[(S, Wk)]
    e, n = (float(x.loc[qb, "e"]), float(x.loc[qb, "w"])) if qb in x.index else (0.0, 0.0)
    return (e + QBQ["prior"] * QBQ["k"]) / (n + QBQ["k"])


def _weekly(S):
    p = path("nfl", f"stats_player_week_{S}.parquet")
    W = pd.read_parquet(p, columns=["player_id", "player_display_name", "season", "week", "season_type", "team", "targets", "carries"])
    return W[W.season_type == "REG"]


def _ftn(S):
    try:
        p = download(f"{ND.BASE}/ftn_charting/ftn_charting_{S}.parquet", path("nfl", f"ftn_charting_{S}.parquet"), 12.0 if S >= ND.current_season() else None)
        f = pd.read_parquet(p, columns=["nflverse_game_id", "nflverse_play_id", "week", "n_blitzers", "is_play_action", "is_no_huddle"])
        d = pd.read_parquet(path("nfl", f"pbp_{S}.parquet"), columns=["game_id", "play_id", "week", "season_type", "posteam", "defteam", "qb_dropback", "play_type"])
        d = d[(d.season_type == "REG") & d.play_type.isin(["pass", "run"])]
        return d.merge(f.drop(columns="week").rename(columns={"nflverse_game_id": "game_id", "nflverse_play_id": "play_id"}), on=["game_id", "play_id"], how="inner")
    except Exception:
        return None


def features(pid, name, team, opp, S, Wk, gm, g_all):
    cal = load_cal("nfl_extra"); means = cal.get("means", {})
    out, notes = {}, []
    W = _weekly(S)
    before = W[W.week < Wk]
    # snap-share trend
    try:
        pl = pd.read_parquet(path("nfl", "players.parquet"), columns=["gsis_id", "pfr_id"])
        pfr = pl.loc[pl.gsis_id == pid, "pfr_id"].dropna()
        sn = pd.read_parquet(path("nfl", f"snap_counts_{S}.parquet"), columns=["pfr_player_id", "week", "game_type", "offense_pct"])
        sn = sn[(sn.pfr_player_id == pfr.iloc[0]) & (sn.game_type == "REG") & (sn.week < Wk)].sort_values("week") if len(pfr) else sn.iloc[0:0]
        if len(sn) >= 3:
            out["f_snap"] = float(sn.tail(2).offense_pct.mean() / sn.offense_pct.mean())
            notes.append(f"snap share last 2 {sn.tail(2).offense_pct.mean():.0%} vs season {sn.offense_pct.mean():.0%}")
    except Exception:
        pass
    # vacated targets / carries: regulars listed Out or Doubtful this week (or out per news override)
    inj = ND.injuries(S)
    outs = set()
    if not inj.empty:
        x = inj[(inj.week == Wk) & (inj.team == team) & inj.report_status.isin(["Out", "Doubtful"])]
        outs = set(x.full_name)
    tb = before[before.team == team]
    for kind, col, thr in (("f_vac", "targets", 0.12), ("f_vac_car", "carries", 0.20)):
        tot = tb.groupby("week")[col].transform("sum").replace(0, np.nan)
        sh = (tb[col] / tot).groupby(tb.player_id).mean(); cnt = tb.groupby("player_id").size()
        nm = tb.drop_duplicates("player_id").set_index("player_id").player_display_name
        regs = [p for p in sh[(sh >= thr) & (cnt >= 2)].index if p != pid]
        gone = [p for p in regs if nm.get(p) in outs or is_out(nm.get(p, ""))]
        v = float(sh[gone].sum()) if gone else 0.0
        out[kind] = 1.0 + v
        if gone:
            notes.append(f"{'targets' if col == 'targets' else 'carries'} vacated {v:.0%} ({', '.join(nm[p] for p in gone)})")
    # QB change: the game's listed starter (or the --qb news override) vs the team's starter last game
    side = "home" if gm.home_team == team else "away"
    prev = g_all[((g_all.home_team == team) | (g_all.away_team == team)) & (g_all.date < pd.Timestamp(gm.gameday)) & g_all.home_score.notna()].sort_values("date")
    now_id, now_nm = _starter(gm, side, team)
    if len(prev) and pd.notna(now_id):
        pr = prev.iloc[-1]; pq = pr.home_qb_id if pr.home_team == team else pr.away_qb_id
        out["f_qbchg"] = float(np.exp(float(pq != now_id)))
        if pq != now_id:
            notes.append(f"QB change: {now_nm} starts after {pr.home_qb_name if pr.home_team == team else pr.away_qb_name} started last game")
        # signed QB quality (nfl-scout, Nov 29, 2026): this game's starter vs the team's earlier starters this season,
        # EPA per dropback before this week, shrunk toward a backup-level prior (research/backtests/P3_qb_quality*.py)
        try:
            ids = [(r.home_qb_id if r.home_team == team else r.away_qb_id) for r in prev[prev.season == S].itertuples()]
            if ids:
                qn, qp = _qbq(now_id, S, Wk), [_qbq(i, S, Wk) for i in ids]
                w = np.array([QBQ["decay"] ** (len(ids) - 1 - i) for i in range(len(ids))])
                delta = float(qn - (w * np.array(qp)).sum() / w.sum())
                out["f_qbq"] = float(np.exp(delta))
                if abs(delta) >= 0.03:
                    notes.append(f"QB quality: {now_nm} {qn:+.2f} EPA/dropback vs {np.mean(qp):+.2f} for {team}'s earlier starters this season")
        except Exception:
            pass
        # team pass volume with this starter (nfl-scout, Nov 29, 2026; research/backtests/P3_qb_volume.py): his earlier
        # starts this season vs all earlier games, shrunk with QBVOL_K games toward the all-games mean
        try:
            cur = prev[prev.season == S]
            if len(cur) >= 2:
                A = pd.read_parquet(path("nfl", f"stats_player_week_{S}.parquet"), columns=["team", "week", "season_type", "attempts"])
                A = A[(A.season_type == "REG") & (A.team == team) & (A.week < Wk)].groupby("week").attempts.sum()
                wk_qb = {int(r.week): (r.home_qb_id if r.home_team == team else r.away_qb_id) for r in cur.itertuples()}
                att = pd.Series({w: A.get(w) for w in wk_qb if w in A.index}, dtype=float).dropna()
                mine = att[[w for w in att.index if wk_qb[w] == now_id]]
                if 0 < len(mine) < len(att):
                    a_all = float(att.mean())
                    v = ((len(mine) * float(mine.mean()) + QBVOL_K * a_all) / (len(mine) + QBVOL_K)) / a_all
                    out["f_qbvol"] = float(v)
                    if abs(v - 1) >= 0.03:
                        notes.append(f"{team} threw {mine.mean():.0f} times a game in {now_nm}'s {len(mine)} start(s) vs {a_all:.0f} in all its games")
        except Exception:
            pass
    # coming off a bye (13+ days of rest): backs ran for ~13% more than projected (round 2, Nov 29, 2026)
    rest = gm.get(f"{side}_rest")
    if pd.notna(rest):
        out["f_bye"] = float(np.e if float(rest) >= 13 else 1.0)
        if float(rest) >= 13:
            notes.append(f"{team} coming off a bye ({int(rest)} days rest)")
    # FTN tendencies (season to date)
    j = _ftn(S)
    if j is not None:
        j = j[j.week < Wk]
        db = j[j.qb_dropback == 1]
        ob = db[db.defteam == opp]
        if ob.game_id.nunique() >= 2:
            br = float((ob.n_blitzers > 0).mean()); out["f_blitz"] = float(np.exp(br - means.get("blitz", 0.276)))
            notes.append(f"{opp} blitz rate {br:.0%} (league {means.get('blitz', 0.276):.0%})")
        td = db[db.posteam == team]
        if td.game_id.nunique() >= 2:
            pa = float(td.is_play_action.mean()); out["f_pa"] = float(np.exp((pa - means.get("pa", 0.225)) * 2))
            notes.append(f"{team} play-action rate {pa:.0%} (league {means.get('pa', 0.225):.0%})")
        ta = j[j.posteam == team]
        if ta.game_id.nunique() >= 2:
            nh = float(ta.is_no_huddle.mean()); out["f_nohuddle_pre"] = float(np.exp((nh - means.get("nohuddle", 0.087)) * 5))
            notes.append(f"{team} no-huddle rate {nh:.0%} (league {means.get('nohuddle', 0.087):.0%})")
    return out, notes


def factor(mk, feats):
    keep = (load_cal("nfl_extra").get(mk) or {}).get("keep", {})
    f, used = 1.0, []
    for k, b in keep.items():
        v = feats.get(k)
        if v is None or not np.isfinite(v) or v <= 0:
            continue
        m = v ** b
        f *= m
        used.append((k, m))
    return f, used


LABEL = {"f_snap": "snap trend", "f_vac": "vacated targets", "f_vac_car": "vacated carries", "f_blitz": "opponent blitz rate",
         "f_pa": "play-action rate", "f_qbchg": "QB change", "f_nohuddle_pre": "no-huddle rate", "f_bye": "coming off a bye",
         "f_qbq": "QB quality vs earlier starters", "f_qbvol": "team pass volume with this starter"}


def qb_spread(pid, S, Wk, sm, mk):
    """Passing yards only (round 2, Nov 29, 2026): scale the simulated spread around its median by (his own game-to-game
    variation / the engine's)^b. It improved the whole-distribution score and the tails in both test directions."""
    d = (load_cal("nfl_extra").get("passyd") or {}).get("dispersion")
    if mk != "passyd" or not d:
        return sm, None
    W = pd.read_parquet(path("nfl", f"stats_player_week_{S}.parquet"), columns=["player_id", "season_type", "week", "passing_yards"])
    x = W[(W.player_id == pid) & (W.season_type == "REG") & (W.week < Wk)].passing_yards
    if len(x) < d.get("min_games", 6):
        return sm, None
    cv = float(x.std() / max(x.mean(), 1.0))
    q15, q85 = np.percentile(sm, [15, 85])
    eng = float((q85 - q15) / 2.07 / max(np.mean(sm), 1.0))
    if eng <= 0:
        return sm, None
    s = float((cv / eng) ** d["b"])
    med = float(np.median(sm))
    return np.round(med + (sm - med) * s), (cv, eng, s)
