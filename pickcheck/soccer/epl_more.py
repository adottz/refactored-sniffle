"""The Premier League layer of the soccer app: shots, shots on target, tackles and keeper saves for players, the books' own chances,
and the team side (table, xG, halves, head to head, referee, rest, what each defence allows by position, score grid).

Used by pickcheck.pro_soccer on every build; everything here is free (the books' numbers come from a saved pull, epl_lines.py).

Players. Shots and shots on target: the tested La Liga share model (players_hl) on Premier League box scores (Highlightly). Saves and
tackles: FPL gameweek data. All scored out of sample in research/epl_props_tests.py; only lines that beat both baselines are listed
(calibration/soccer_epl_props.json).
The La Liga model's last-step correction (Platt) is left out: it squeezed the Premier League's best shooters too low (top 15%: said 45%
for 1+ on target, hit 56%; without it 51%).
Books. US books post only the "yes" side of Premier League player props, so the usual two-sided no-vig chance can't be computed. Each
book's prices are pulled down by one power (p ** k), k chosen per book and market so that its players add up to as many scorers (shooters,
assisters, bookings) as the tested model expects over the same regular starters, whose overall rate matches the season's. The order and the
gaps between players stay the book's own. fair_books() returns the median across books.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import load_cal
from ..pricing import blend
from . import data as D
from . import players as PL

_TR = str.maketrans({"ø": "o", "Ø": "O", "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ß": "ss", "æ": "ae", "Æ": "Ae", "ı": "i"})
SHOW = {"sot": (0.5, 1.5, 2.5), "shots": (1.5, 2.5, 3.5), "tackles": (1.5,), "saves": (2.5, 3.5, 4.5)}      # 1+ tackle and 2+ saves tested fine but are near-certain: no use as picks
KMAX = {"sot": 8, "shots": 12, "tackles": 12, "saves": 14}


def norm(s):
    return PL._norm(str(s or "").translate(_TR))


def _r(v, n=2):
    return None if v is None or (isinstance(v, (float, np.floating)) and not np.isfinite(v)) else round(float(v), n)


def pick_name(q, cands):
    """The candidate (key, full name, short name) a feed's name means, or None. Two shared name words, or one when either side has only
    one or it covers his shirt name; ties go to the best overlap. Spelling slips (Yeremi / Yeremy) fall back to the strict matcher."""
    from ..findname import best_match
    k, best = set(norm(q).split()), None
    if not k:
        return None
    for key, full, web in cands:
        f, w = set(norm(full).split()), set(norm(web).split())
        f |= w
        i = len(k & f)
        if i >= 2 or (i == 1 and (len(k) == 1 or len(f) == 1 or (w and w <= k))):
            s = i / len(k) + i / len(f)
            if best is None or s > best[0]:
                best = (s, key)
    if best:
        return best[1]
    names = [norm(c[1]) for c in cands]
    j = best_match(norm(q), names)
    return None if j is None else cands[j][0]


# ---------------------------------------------------------------- player games
def fpl_extra(b):
    """Tackles, saves and the other counting stats per player and finished gameweek (FPL)."""
    rows = []
    for e in b["events"]:
        if e["finished"]:
            for x in PL.live(e["id"], True)["elements"]:
                s = x["stats"]
                if s["minutes"]:
                    rows.append(dict(id=x["id"], gw=e["id"], tackles=s["tackles"], saves=s["saves"], cbi=s["clearances_blocks_interceptions"], recov=s["recoveries"],
                                     thr=float(s["threat"]), cre=float(s["creativity"]), xgc=float(s["expected_goals_conceded"])))
    return pd.DataFrame(rows)


def link_hl(F, G):
    """FPL id -> Highlightly id (same team, matching name)."""
    fdn = sorted(set(G.fd_team.dropna()))
    out = {}
    H = G[G.minutes > 0].groupby("id").agg(name=("name", "last"), full=("full", "last"), team=("fd_team", "last")).reset_index()
    for t, x in F[F.minutes > 0].groupby("fd_team"):
        if t not in fdn:
            continue
        h = H[H.team == t]
        c = x.groupby("id").agg(full=("full", "last"), web=("web_name", "last")).reset_index()
        cands = [(int(r.id), r.full, r.web) for r in c.itertuples()]
        for r in h.itertuples():
            k = pick_name(r.full or r.name, cands) or pick_name(r.name, cands)
            if k is not None and k not in out:
                out[k] = int(r.id)
    return out


class Season:
    """Everything about this season's player games, loaded once per build."""

    def __init__(self, log=print):
        from . import players_hl as HLP
        self.HLP = HLP
        F, b = PL.player_games()
        F = PL.attach_context(F.merge(fpl_extra(b), on=["id", "gw"], how="left"), b)
        F["full"] = F.first_name + " " + F.second_name
        self.F, self.b, self.next_gw = F, b, int(F.gw.max()) + 1
        self.cal = load_cal("soccer_epl_props")
        self.prm = load_cal("soccer_players_SP1").get("params") or {}
        self.G, self.hl = pd.DataFrame(), {}
        try:
            G = HLP.player_games("Premier League")
            if not G.empty:
                self.G, self.hl = G, link_hl(F, G)
        except Exception as e:
            log(f"Premier League box scores unavailable ({type(e).__name__}: {str(e)[:100]}): no shots props")
        C = HLP.team_preds("E0")
        self.pred = {(r.home, r.away): r for r in C.itertuples()}
        self.S = PL.state(F, self.next_gw)
        w = PL.DECAY ** (self.next_gw - 1 - F.gw)
        x = pd.DataFrame(dict(id=F.id, w=w, a=w * (F.minutes > 0))).groupby("id").sum()
        self.p_app = (x.a / x.w).to_dict()
        self.Sh = HLP.shot_state(self.G.assign(gw=0), 1) if not self.G.empty else pd.DataFrame()      # every cached match counts
        log(f"Premier League box scores: {self.G.match.nunique() if len(self.G) else 0} matches, {len(self.hl)} players linked to FPL")

    def ok(self, stat, line):
        return bool((self.cal.get(f"{stat}_{line}") or {}).get("beats_baseline"))

    # -------------------------------------------------------- props
    def _paths(self, pid, path=None):
        s = self.S.loc[pid]
        if path:
            return [(1.0, float(s.m_start if path == "start" else s.m_sub))]
        return [(float(s.p_start), float(s.m_start)), (1 - float(s.p_start), float(s.m_sub))]

    def ge(self, pid, stat, team_exp, opp_fd=None, path=None):
        """[P(1+), P(2+), ...] for a count stat, mixing his starter and bench minutes (path: "start" or "bench" alone); None without data."""
        H, n = self.HLP, KMAX[stat]
        if pid not in self.S.index:
            return None
        if stat in ("sot", "shots"):
            h = self.hl.get(pid)
            if h is None or h not in self.Sh.index or team_exp is None:
                return None
            z, K, c, r = self.Sh.loc[h], self.prm[f"K_{stat}"], self.prm[f"c_{stat}"], self.prm[f"r_{stat}"]
            share = (z[f"{stat}_s"] + K * z[f"p_{stat}"]) / (z[f"on_{stat}_s"] + K)
            mus = [(w, team_exp * share * m / 90 * c) for w, m in self._paths(pid, path)]
            p = [sum(w * float(H.nb_sf(k, mu, r)) for w, mu in mus) for k in range(1, n + 1)]
            return list(np.minimum.accumulate(p)), float(share)
        if stat == "tackles":
            v = self.cal.get("tackles_fit")
            f = self.F[self.F.minutes > 0]
            if not v:
                return None
            me, K = f[f.id == pid], np.exp(v[0])
            if not hasattr(self, "_tk"):
                tk = f.groupby(["fixture", "team", "fd_opp"]).tackles.sum().reset_index()
                o = tk.groupby("fd_opp").tackles.mean()
                self._tk = (f.groupby("pos").apply(lambda z: z.tackles.sum() / z.minutes.sum(), include_groups=False), o / o.mean())
            pr, ctx = self._tk
            rate = (me.tackles.sum() + K * pr[me.pos.iloc[-1]]) / (me.minutes.sum() + K) * np.exp(v[2]) * float(ctx.get(opp_fd, 1.0)) ** v[3]
            mus = [(w, rate * m) for w, m in self._paths(pid, path)]
            return [sum(w * float(H.nb_sf(k, mu, np.exp(v[1]))) for w, mu in mus) for k in range(1, n + 1)], float(rate * 90)
        if stat == "saves":
            v = self.cal.get("saves_fit")
            if not v or team_exp is None:          # team_exp: the opponent's expected shots on target
                return None
            mu = np.exp(v[0]) * team_exp ** v[1]
            return [float(H.nb_sf(k, mu, min(np.exp(v[2]), 1e5))) for k in range(1, n + 1)], float(mu)
        return None

    def extra_log(self, pid):
        """gameweek -> his box-score extras that match (shots only where the box score is cached)."""
        out = {int(r.gw): dict(tackles=int(r.tackles or 0), saves=int(r.saves or 0)) for r in self.F[(self.F.id == pid) & (self.F.minutes > 0)].itertuples()}
        h = self.hl.get(pid)
        if h is not None:
            me = {str(pd.Timestamp(r.kickoff_time).date()): int(r.gw) for r in self.F[self.F.id == pid].itertuples()}
            for r in self.G[(self.G.id == h) & (self.G.minutes > 0)].itertuples():
                g = me.get(str(r.date.date()))
                if g in out:
                    out[g].update(shots=int(r.shots), sot=int(r.sot), key=int(r.key), fouls=int(r.fouls), fouled=int(r.fouled))
        return out

    # -------------------------------------------------------- his advanced numbers, ranked at his position
    def adv(self):
        if hasattr(self, "_adv"):
            return self._adv
        f = self.F[self.F.minutes > 0].copy()
        f["gi"] = f.goals + f.assists
        base = [("xg90", "xg"), ("xa90", "xa"), ("thr90", "thr"), ("cre90", "cre"), ("tk90", "tackles"), ("rec90", "recov"), ("cbi90", "cbi"), ("sv90", "saves")]

        def table(x, cols):
            g = x.groupby("id")
            t = pd.DataFrame({k: g[c].sum() / g.minutes.sum() * 90 for k, c in cols})
            t["min"], t["pos"] = g.minutes.sum(), g.pos.last()
            return t
        A = table(f, base)
        g = f.groupby("id")
        A["fin"] = g.goals.sum() - g.xg.sum()
        A3 = table(f.sort_values("gw").groupby("id").tail(3), base)
        A3["fin"] = f.sort_values("gw").groupby("id").tail(3).groupby("id").apply(lambda z: z.goals.sum() - z.xg.sum(), include_groups=False)
        out = {}
        keep = A[A["min"] >= 450]
        for k in [c for c, _ in base] + ["fin"]:
            rk = keep.groupby("pos")[k].rank(ascending=False, method="min"); n = keep.groupby("pos").size()
            for i in A.index:
                out.setdefault(int(i), {})[k] = dict(season=_r(A.at[i, k], 2), last3=_r(A3.at[i, k], 2), rank=int(rk[i]) if i in rk.index and pd.notna(rk[i]) else None, of=int(n[A.at[i, "pos"]]) if A.at[i, "pos"] in n else None)
        if len(self.G):
            h = self.G[self.G.minutes > 0].copy()
            hb = [("sh90", "shots"), ("sot90", "sot"), ("key90", "key"), ("fl90", "fouls"), ("fd90", "fouled"), ("off90", "off"), ("dr90", "drib")]
            B, B3 = table(h, hb), table(h.sort_values("date").groupby("id").tail(3), hb)
            for X, src in ((B, h), (B3, h.sort_values("date").groupby("id").tail(3))):
                q = src.groupby("id")
                X["acc"] = q.sot.sum() / q.shots.sum().replace(0, np.nan)
                X["xgsh"] = q.xg.sum() / q.shots.sum().replace(0, np.nan)
            keep = B[B["min"] >= 270]
            back = {v: k for k, v in self.hl.items()}
            for k in [c for c, _ in hb] + ["acc", "xgsh"]:
                sub = keep if k not in ("acc", "xgsh") else keep[keep.index.map(h.groupby("id").shots.sum()) >= 10]
                rk = sub.groupby("pos")[k].rank(ascending=False, method="min"); n = sub.groupby("pos")[k].count()
                for i in B.index:
                    p = back.get(i)
                    if p is not None:
                        out.setdefault(p, {})[k] = dict(season=_r(B.at[i, k], 2 if k not in ("acc", "xgsh") else 3), last3=_r(B3.at[i, k], 2 if k not in ("acc", "xgsh") else 3),
                                                        rank=int(rk[i]) if i in rk.index and pd.notna(rk[i]) else None, of=int(n.get(B.at[i, "pos"], 0)) or None)
        self._adv = out
        return out

    # -------------------------------------------------------- what each defence allows by position
    def allowed(self):
        """{fd team: {pos: {stat: [season, rank, last 5, rank last 5]}}}, league averages. Rank 1 of 20 = allows the most."""
        f = self.F[self.F.minutes > 0]
        T = f.groupby(["fd_opp", "gw", "pos"])[["goals", "assists", "xg", "xa", "tackles", "cards"]].sum().rename(columns={"cards": "card"}).reset_index()
        out, league = {}, {}
        for pos in ("DEF", "MID", "FWD"):
            x = T[T.pos == pos]
            full = pd.MultiIndex.from_frame(f[["fd_opp", "gw"]].drop_duplicates())
            x = x.set_index(["fd_opp", "gw"]).reindex(full).drop(columns="pos").fillna(0).reset_index()
            for st in ("goals", "xg", "assists", "xa", "card", "tackles"):
                s = x.groupby("fd_opp")[st].mean(); l5 = x.sort_values("gw").groupby("fd_opp").tail(5).groupby("fd_opp")[st].mean()
                a, b = s.rank(ascending=False, method="min"), l5.rank(ascending=False, method="min")
                league.setdefault(pos, {})[st] = [_r(s.mean()), _r(l5.mean())]
                for t in s.index:
                    out.setdefault(t, {}).setdefault(pos, {})[st] = [_r(s[t]), int(a[t]), _r(l5[t]), int(b[t])]
        return out, league

    def missing(self, fd_team, out_ids):
        """How much of a team's season its absent players carry: share of minutes, xG and xA (their totals over the team's)."""
        f = self.F[(self.F.fd_team == fd_team) & (self.F.minutes > 0)]
        g = f.groupby("id")[["minutes", "xg", "xa", "goals", "assists"]].sum()
        tot = f[["minutes", "xg", "xa"]].sum()
        L = [dict(id=int(i), min=int(g.at[i, "minutes"]), goals=int(g.at[i, "goals"]), assists=int(g.at[i, "assists"]), xg=_r(g.at[i, "xg"] / max(tot.xg, 1e-9), 3), xa=_r(g.at[i, "xa"] / max(tot.xa, 1e-9), 3))
             for i in out_ids if i in g.index]
        return sorted(L, key=lambda z: -(z["xg"] + z["xa"]))


# ---------------------------------------------------------------- the books
def fair_books(book_rows, X, model):
    """book_rows: epl_lines.load() rows (their bk entries carry each book's own yes chance / a usual total). X: one row per player on the
    board: id, name, web, match, p_app, reg (a regular starter: only these set each book's cut, because a book prices a man as a starter). model(id, stat, line) -> the model's chance or None.
    Returns {(id, stat, line): dict(p, n, bk)} and {(book, stat): k}."""
    from scipy.optimize import brentq

    from .epl_lines import DEFAULT_SUM
    cands = {}
    for r in X:
        cands.setdefault(r["match"], []).append((r["id"], r["name"], r["web"]))
    app = {r["id"]: r["p_app"] if r["reg"] else 0.0 for r in X}
    raw, unmatched, memo = [], set(), {}
    for r in book_rows:
        m = (r["home"], r["away"])
        if m not in cands:
            continue
        if (m, r["player"]) not in memo:
            memo[(m, r["player"])] = pick_name(r["player"], cands[m])
        i = memo[(m, r["player"])]
        if i is None:
            unmatched.add(r["player"])
            continue
        for b, _, p in r["bk"]:
            raw.append((b, r["stat"], float(r["line"]), i, min(p * (DEFAULT_SUM[r["stat"]] if r["one_sided"] else 1.0), 0.995), bool(r["one_sided"])))
    ks = {}
    A = pd.DataFrame(raw, columns=["book", "stat", "line", "id", "p", "one"]).drop_duplicates(["book", "stat", "line", "id"])
    for (b, st), x in A[A.one].groupby(["book", "stat"]):
        q = [(app.get(z.id, 0), z.p, model(z.id, st, z.line)) for z in x.itertuples()]
        q = [(w, p, mo) for w, p, mo in q if mo is not None and w > 0]
        if len(q) < 20:
            continue
        w, p, mo = (np.array(v, float) for v in zip(*q))
        f = lambda k: float((w * p ** k).sum() - (w * mo).sum())
        try:
            ks[(b, st)] = float(np.clip(brentq(f, 0.6, 4.0), 1.03, 2.2))
        except ValueError:
            pass
    padded = {st for st in {s for _, s in ks} if np.median([k for (b, s), k in ks.items() if s == st]) > MAX_K}
    A = A[~A.stat.isin(padded)]                     # a cut this deep can't be read back out: that market is left to our model alone
    med = {st: float(np.median([k for (b, s), k in ks.items() if s == st])) for st in {s for _, s in ks}}
    out = {}
    for (i, st, ln), x in A.groupby(["id", "stat", "line"]):
        v = [(z.book, z.p if not z.one else z.p ** ks.get((z.book, st), med.get(st, 1.2))) for z in x.itertuples()]
        out[(int(i), st, float(ln))] = dict(p=float(np.median([a for _, a in v])), n=len(v), bk=[[b, float(ln), round(a, 3)] for b, a in v])
    return out, ks, sorted(unmatched)


MAX_K = 1.7        # above this the prices are so padded that what's left after taking the cut out is guesswork (2+ shots, Dec 27, 2026: k 2.1)
W_MODEL = 0.5      # soccer: books and model weigh the same. The books' side is an estimate here (one-sided prices), and nothing is graded yet


def shift_ge(ge, books, w=W_MODEL):
    """Move a model's [P(1+), P(2+), ...] onto the real chance (half the books, half the model, in log-odds) at every line the books post, the lines
    between and beyond by the nearest shifts. books: {line: chance}. Returns the new list."""
    if not books:
        return list(ge)
    lg = lambda p: float(np.log(np.clip(p, 1e-6, 1 - 1e-6) / (1 - np.clip(p, 1e-6, 1 - 1e-6))))
    xs = sorted(ln for ln in books if int(ln + 0.5) - 1 < len(ge))
    if not xs:
        return list(ge)
    sh = [lg(blend(ge[int(ln + 0.5) - 1], books[ln], w)) - lg(ge[int(ln + 0.5) - 1]) for ln in xs]
    out = [1 / (1 + np.exp(-(lg(p) + float(np.interp(k + 0.5, xs, sh))))) for k, p in enumerate(ge)]
    return [float(v) for v in np.minimum.accumulate(out)]


# ---------------------------------------------------------------- the team side
TEAM_KEYS = [("goals", "Goals", 2), ("xg", "xG (expected goals)", 2), ("shots", "Shots", 1), ("sot", "Shots on target", 1), ("corners", "Corners", 1),
             ("h1", "First-half goals", 2), ("h2", "Second-half goals", 2)]


def _long(E, season):
    x = E[(E.season == season) & E.FTHG.notna()].copy()
    for c in ("HTHG", "HTAG", "HxG", "AxG", "HF", "AF", "HY", "AY", "HR", "AR"):
        x[c] = pd.to_numeric(x[c], errors="coerce") if c in x else np.nan
    col = dict(goals=("FTHG", "FTAG"), xg=("HxG", "AxG"), shots=("HS", "AS"), sot=("HST", "AST"), corners=("HC", "AC"), fouls=("HF", "AF"), h1=("HTHG", "HTAG"))
    out = []
    for r in x.sort_values("date").to_dict("records"):
        for h in (1, 0):
            z = dict(team=r["home"] if h else r["away"], opp=r["away"] if h else r["home"], h=h, date=r["date"])
            for k, (a, b) in col.items():
                z[k], z[k + "_a"] = (r.get(a), r.get(b)) if h else (r.get(b), r.get(a))
            z["h2"], z["h2_a"] = z["goals"] - z["h1"], z["goals_a"] - z["h1_a"]
            z["card"], z["card_a"] = ((r["HY"] + r["HR"]), (r["AY"] + r["AR"])) if h else ((r["AY"] + r["AR"]), (r["HY"] + r["HR"]))
            out.append(z)
    return pd.DataFrame(out)


def team_board(E, season, short):
    """The table and every team's attack and defence numbers with ranks of 20. short: football-data name -> code."""
    T = _long(E, season)
    keys = [k for k, _, _ in TEAM_KEYS] + ["fouls", "card"]
    out = {}
    s = T.groupby("team")[[c for k in keys for c in (k, k + "_a")]].mean()
    l5 = T.groupby("team").tail(5).groupby("team")[[c for k in keys for c in (k, k + "_a")]].mean()
    ven = T.groupby(["team", "h"])[[c for k in keys for c in (k, k + "_a")]].mean()
    pts = lambda z: int(((z.goals > z.goals_a) * 3 + (z.goals == z.goals_a) * 1).sum())
    tab = []
    for t, z in T.groupby("team"):
        w, d = int((z.goals > z.goals_a).sum()), int((z.goals == z.goals_a).sum())
        tab.append(dict(fd=t, team=short.get(t, t), n=len(z), w=w, d=d, l=len(z) - w - d, gf=int(z.goals.sum()), ga=int(z.goals_a.sum()), pts=pts(z), pts5=pts(z.tail(5)),
                        xgf=_r(z.xg.sum(), 1), xga=_r(z.xg_a.sum(), 1), form="".join("W" if a > b else "D" if a == b else "L" for a, b in zip(z.goals.tail(5), z.goals_a.tail(5))),
                        hp=pts(z[z.h == 1]), hn=int((z.h == 1).sum()), ap=pts(z[z.h == 0]), an=int((z.h == 0).sum()), last=str(z.date.max().date())))
    tab.sort(key=lambda z: (-z["pts"], -(z["gf"] - z["ga"]), -z["gf"]))
    for i, z in enumerate(tab):
        z["pos"] = i + 1
    xgd = sorted(tab, key=lambda z: -(z["xgf"] - z["xga"]))
    for i, z in enumerate(xgd):
        z["xpos"] = i + 1
    for t in s.index:
        o = out.setdefault(t, dict(att={}, deff={}))
        for k in keys:
            ra = s[k].rank(ascending=False, method="min"); rd = s[k + "_a"].rank(ascending=True, method="min")       # 1 = the best attack / the best defence
            v = lambda col, h: _r(ven.at[(t, h), col]) if (t, h) in ven.index else None
            o["att"][k] = [_r(s.at[t, k]), int(ra[t]), _r(l5.at[t, k]), v(k, 1), v(k, 0)]
            o["deff"][k] = [_r(s.at[t, k + "_a"]), int(rd[t]), _r(l5.at[t, k + "_a"]), v(k + "_a", 1), v(k + "_a", 0)]
        z = T[T.team == t]
        o["ht"] = dict(lead=_r((z.h1 > z.h1_a).mean(), 3), level=_r((z.h1 == z.h1_a).mean(), 3), scored1=_r((z.h1 > 0).mean(), 3), conc1=_r((z.h1_a > 0).mean(), 3))
    return out, tab


def add_results(tab, fx, fdn, E, season, short):
    """Results FPL already has that football-data doesn't yet (yesterday's matches): points and goals into the table; xG waits."""
    have = {(r.home, r.away) for r in E[(E.season == season) & E.FTHG.notna()].itertuples()}
    by = {z["fd"]: z for z in tab}
    for z in tab:
        z["gfx"], z["gax"] = z["gf"], z["ga"]              # the goals that go with the xG totals
    for f in fx[fx.finished_provisional == True].sort_values("kickoff_time").itertuples():
        h, a = fdn.get(f.team_h), fdn.get(f.team_a)
        if (h, a) in have or pd.isna(f.team_h_score) or h not in by or a not in by:
            continue
        for t, x, y, home in ((h, int(f.team_h_score), int(f.team_a_score), 1), (a, int(f.team_a_score), int(f.team_h_score), 0)):
            z, r = by[t], "W" if x > y else "D" if x == y else "L"
            pt = {"W": 3, "D": 1, "L": 0}
            z.update(n=z["n"] + 1, gf=z["gf"] + x, ga=z["ga"] + y, pts=z["pts"] + pt[r], form=(z["form"] + r)[-5:], w=z["w"] + (r == "W"), d=z["d"] + (r == "D"), l=z["l"] + (r == "L"))
            z["pts5"] = sum(pt[c] for c in z["form"]); k = "h" if home else "a"
            z[k + "p"] += pt[r]; z[k + "n"] += 1; z["last"] = str(f.kickoff_time)[:10]
    tab.sort(key=lambda z: (-z["pts"], -(z["gf"] - z["ga"]), -z["gf"]))
    for i, z in enumerate(tab):
        z["pos"] = i + 1


def rest_days(fx, tid, ko):
    """Days since the club's last league match (cups and Europe aren't in this feed)."""
    k = pd.to_datetime(fx[((fx.team_h == tid) | (fx.team_a == tid)) & (fx.started == True)].kickoff_time, utc=True)
    k = k[k < ko]
    return None if k.empty else int((ko.normalize() - k.max().normalize()).days)


def h2h(E, home, away, n=6):
    x = E[(((E.home == home) & (E.away == away)) | ((E.home == away) & (E.away == home))) & E.FTHG.notna()].sort_values("date", ascending=False).head(n)
    f = lambda v: None if pd.isna(v) else int(v)
    return [dict(d=str(r["date"].date()), h=int(r["home"] == home), hg=f(r["FTHG"]), ag=f(r["FTAG"]), hs=f(r.get("HST")), as_=f(r.get("AST")), co=f((r.get("HC") or 0) + (r.get("AC") or 0)),
                 ca=f(sum(pd.to_numeric(pd.Series([r.get(c) for c in ("HY", "AY", "HR", "AR")]), errors="coerce").fillna(0)))) for r in x.to_dict("records")]


def referee(E, name, season):
    """The referee's Premier League record in the data: cards, fouls and reds a match, against the league."""
    if not isinstance(name, str) or not name.strip():
        return None
    x = E[E.FTHG.notna()].copy()
    for c in ("HY", "AY", "HR", "AR", "HF", "AF"):
        x[c] = pd.to_numeric(x[c], errors="coerce")
    x["cards"], x["fouls"], x["reds"] = x.HY + x.AY + x.HR + x.AR, x.HF + x.AF, x.HR + x.AR
    m = x[x.Referee.astype(str).str.strip() == name.strip()]
    if m.empty:
        return dict(name=name, n=0)
    cur, lg = m[m.season == season], x[x.season == season]
    return dict(name=name, n=len(m), cards=_r(m.cards.mean()), n_now=len(cur), cards_now=_r(cur.cards.mean()) if len(cur) else None, fouls_now=_r(cur.fouls.mean(), 1) if len(cur) else None,
                reds=int(m.reds.sum()), lg_cards=_r(lg.cards.mean()), lg_fouls=_r(lg.fouls.mean(), 1), o35=_r((m.cards > 3.5).mean(), 3), o45=_r((m.cards > 4.5).mean(), 3),
                last=[int(v) for v in m.sort_values("date").cards.tail(6)])


def grid(M, n=6):
    """Chance of every score up to 5-5 (home rows), the rest folded into the last row and column."""
    Z = np.zeros((n, n))
    for i in range(M.shape[0]):
        for j in range(M.shape[1]):
            Z[min(i, n - 1), min(j, n - 1)] += M[i, j]
    return [[round(float(v), 4) for v in r] for r in Z]


H1_SHARE = 0.44     # share of a match's goals scored in the first half (Premier League, five seasons: .45, then .42)


def more_markets(M, h, a, lh, la, S_exp):
    """Extra match markets off the same score matrix (clean sheets, win to nil, by 2+, both score and 3+), first-half goals, and team
    corners, shots on target and cards from the tested team-stats model. All are the model's (built on the match prices)."""
    i, j = np.indices(M.shape)
    rows = [("nil_h", f"{h} win to nil", float(M[(i > j) & (j == 0)].sum())), ("nil_a", f"{a} win to nil", float(M[(j > i) & (i == 0)].sum())),
            ("cs_h", f"{h} clean sheet", float(M[:, 0].sum())), ("cs_a", f"{a} clean sheet", float(M[0, :].sum())),
            ("by2_h", f"{h} win by 2+", float(M[i - j >= 2].sum())), ("by2_a", f"{a} win by 2+", float(M[j - i >= 2].sum())),
            ("btts25", "Both score and over 2.5", float(M[(i > 0) & (j > 0) & (i + j > 2)].sum()))]
    t = H1_SHARE * (lh + la)
    rows += [("fh05", "First half: a goal", 1 - np.exp(-t)), ("fh15", "First half: 2+ goals", 1 - np.exp(-t) * (1 + t))]
    from . import stats as ST
    for s, lines, lab in (("corners", (4.5, 5.5), "corners"), ("sot", (3.5, 4.5, 5.5), "shots on target"), ("cards", (1.5, 2.5), "cards")):
        E_ = S_exp.get(s)
        if not E_:
            continue
        r = float(E_["cal"].get("r", 30.0))
        for side, nm, mu in (("h", h, E_["lh"]), ("a", a, E_["la"])):
            p = ST.nb_pmf(mu, min(r, 1e4), 60)
            for ln in lines:
                rows.append((f"t{s}_{side}{ln}", f"{nm} over {ln:g} {lab}", float(p[int(ln + 0.5):].sum())))
    return [dict(key=k, label=l, model=_r(p, 4), market=None, blend=_r(p, 4)) for k, l, p in rows]


def edges(g, B, codes, ref, missing, tab):
    """The match in plain sentences, each from the numbers above: mismatches (a top-6 attack against a bottom-6 defence and the reverse),
    results running ahead of or behind the chances, who is missing, the referee, late goals."""
    from .. import pro as PRO
    ordn = lambda n: f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
    out = []
    lab = dict(xg="xG", shots="shots", sot="shots on target", corners="corners")
    nm = {codes["h"]: g["home_name"], codes["a"]: g["away_name"]}
    for me, op in (("h", "a"), ("a", "h")):
        A, Df = B[codes[me]]["att"], B[codes[op]]["deff"]
        for k in ("xg", "sot", "shots", "corners"):
            a, d = A[k], Df[k]
            if a[1] <= 6 and d[1] >= 14:
                out.append((a[1] - d[1], f"{nm[codes[me]]} average {a[0]:g} {lab[k]} a match ({ordn(a[1])}), and {nm[codes[op]]} allow {d[0]:g} ({ordn(d[1])} of 20)."))
            elif a[1] >= 15 and d[1] <= 6:
                out.append((d[1] - a[1], f"{nm[codes[me]]} average only {a[0]:g} {lab[k]} a match ({ordn(a[1])}), and {nm[codes[op]]} allow just {d[0]:g} ({ordn(d[1])}-fewest)." if d[1] > 1 else
                            f"{nm[codes[me]]} average only {a[0]:g} {lab[k]} a match ({ordn(a[1])}), and {nm[codes[op]]} allow the fewest ({d[0]:g})."))
    out = [t for _, t in sorted(out)[:4]]
    for z in tab:
        if z["fd"] in nm:
            gf, ga = z.get("gfx", z["gf"]), z.get("gax", z["ga"])
            df, da = gf - z["xgf"], ga - z["xga"]
            if abs(df) >= 4:
                out.append(f"{nm[z['fd']]} have scored {gf} from {z['xgf']:g} xG: {'finishing better than their chances, which often cools off' if df > 0 else 'worse than their chances, which often picks up'}.")
            if abs(da) >= 4:
                out.append(f"{nm[z['fd']]} have conceded {ga} from {z['xga']:g} xG against: {'more than the chances they gave up' if da > 0 else 'fewer than the chances they gave up'}.")
    for t, L in missing.items():
        x = [z for z in L if z["xg"] + z["xa"] >= 0.08]
        if x:
            out.append(f"{t} are missing " + ", ".join(f"{z['name']} ({z['xg']:.0%} of their xG, {z['xa']:.0%} of their xA)" for z in x[:3]) + ".")
    if ref and ref.get("n", 0) >= 10 and abs(ref["cards"] - ref["lg_cards"]) >= 0.4:
        out.append(f"Referee {ref['name']} has averaged {ref['cards']:g} cards a match over {ref['n']} league games ({'more' if ref['cards'] > ref['lg_cards'] else 'fewer'} than this season's {ref['lg_cards']:g}).")
    return out[:9]
