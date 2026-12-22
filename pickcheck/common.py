"""Shared plumbing: cached downloads, probability helpers, the Verdict object every sport returns."""
from __future__ import annotations

import datetime as dt
import json
import math
import os
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import requests

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("PICKCHECK_DATA", ROOT / "data"))
CAL = Path(__file__).resolve().parent / "calibration"   # committed backtest summaries + calibration fits
UA = {"User-Agent": "pickcheck/1.0 (personal sports research, non-commercial)"}

# News overrides for the current run, set by the CLI (--out, --minutes, --qb): confirmed news turned into model inputs.
OVERRIDES = dict(out=set(), out_raw=[], minutes=None, qb={}, lineup=None)


def norm_name(s):
    import re as _re, unicodedata as _u
    s = _u.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode()
    s = _re.sub(r"(?:[\s,]+(?:jr|sr|ii|iii|iv|v)\.?)+\s*$", " ", s, flags=_re.I)
    return _re.sub(r"[^a-z]", "", s.lower())


def is_out(name):
    return norm_name(name) in OVERRIDES["out"]


# The YES rule (Dec 22, 2026; the owner left it to Claude). With a book price: the books and the model both at 55%+ on the
# same side. On 1,537 graded book lines the books' own number was the best single predictor and the model worked best as a
# second opinion that can say no: books 55%+ and the model 55%+ hit 60.7% of 234, against 58.4% of 137 when the model had to
# be at 60%+, and 48% of 50 when the model leaned the other way (research/yes_rule_tests.py). With no price to check, the
# model alone has to be at 60%+, and the write-up says nothing confirms it.
MODEL_AT = float(os.environ.get("PICKCHECK_MODEL_AT", "0.55"))
MARKET_AT = float(os.environ.get("PICKCHECK_MARKET_AT", "0.55"))
YES_AT = float(os.environ.get("PICKCHECK_YES_AT", "0.60"))

_session = requests.Session()
_session.headers.update(UA)


class Blocked(RuntimeError):
    """A data source refused us (403/429). We report it and never route around it."""


def path(*parts) -> Path:
    p = DATA.joinpath(*parts)
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def fresh(p: Path, max_age_h: float | None) -> bool:
    if not p.exists():
        return False
    if max_age_h is None:
        return True
    return (time.time() - p.stat().st_mtime) / 3600 < max_age_h


def download(url: str, dest: Path, max_age_h: float | None = None, timeout: int = 180) -> Path:
    """Download url to dest unless a copy younger than max_age_h exists (None = keep forever).
    One plain request with an honest User-Agent; a refusal raises Blocked."""
    if fresh(dest, max_age_h):
        return dest
    r = _session.get(url, timeout=timeout)
    if r.status_code in (401, 403, 429):
        if dest.exists():          # keep working from the last good copy, but say so upstream
            return dest
        raise Blocked(f"{url} answered HTTP {r.status_code}")
    r.raise_for_status()
    tmp = dest.with_suffix(dest.suffix + ".part")
    tmp.write_bytes(r.content)
    tmp.replace(dest)
    return dest


def get_json(url: str, cache: Path | None = None, max_age_h: float | None = 1.0, timeout: int = 60):
    if cache is not None:
        download(url, cache, max_age_h, timeout)
        return json.loads(cache.read_text())
    r = _session.get(url, timeout=timeout)
    if r.status_code in (401, 403, 429):
        raise Blocked(f"{url} answered HTTP {r.status_code}")
    r.raise_for_status()
    return r.json()


def file_age_text(p: Path) -> str:
    if not p.exists():
        return "missing"
    t = dt.datetime.fromtimestamp(p.stat().st_mtime, dt.timezone.utc)
    return t.astimezone(ET).strftime("%b %-d %-I:%M %p ET")


# ---------------------------------------------------------------- time
ET = dt.timezone(dt.timedelta(hours=-5))   # replaced below with a DST-aware zone when available
try:
    from zoneinfo import ZoneInfo
    ET = ZoneInfo("America/New_York")
except Exception:  # pragma: no cover
    pass


def today_et() -> dt.date:
    return dt.datetime.now(ET).date()


# ---------------------------------------------------------------- probability helpers
def norm_cdf(x):
    return 0.5 * (1 + np.vectorize(math.erf)(np.asarray(x, float) / math.sqrt(2)))


def logit(p):
    p = np.clip(np.asarray(p, float), 1e-6, 1 - 1e-6)
    return np.log(p / (1 - p))


def sigmoid(z):
    return 1 / (1 + np.exp(-np.asarray(z, float)))


def platt_fit(p, y):
    """Fit a, b in sigmoid(a*logit(p)+b) by maximum likelihood."""
    from scipy.optimize import minimize
    z = logit(p)
    y = np.asarray(y, float)

    def nll(b):
        q = np.clip(sigmoid(b[0] * z + b[1]), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(q) + (1 - y) * np.log(1 - q))
    return [float(v) for v in minimize(nll, [1.0, 0.0], method="BFGS").x]


def platt_apply(ab, p):
    if not ab:
        return np.asarray(p, float)
    return sigmoid(ab[0] * logit(p) + ab[1])


def american_to_prob(odds: float) -> float:
    return 100 / (odds + 100) if odds > 0 else -odds / (-odds + 100)


def line_outcome(dist_values: np.ndarray, dist_probs: np.ndarray, line: float, side: str):
    """P(win), P(push), P(lose) for over/under `line` given a discrete distribution."""
    v = np.asarray(dist_values, float)
    p = np.asarray(dist_probs, float)
    p = p / p.sum()
    over, push, under = p[v > line].sum(), p[v == line].sum(), p[v < line].sum()
    if side == "over":
        return float(over), float(push), float(under)
    return float(under), float(push), float(over)


def sample_outcome(samples: np.ndarray, line: float, side: str):
    s = np.asarray(samples, float)
    over, push, under = (s > line).mean(), (s == line).mean(), (s < line).mean()
    return (float(over), float(push), float(under)) if side == "over" else (float(under), float(push), float(over))


def band_table(p, y, edges=(0.0, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.80, 1.0)):
    """Hit rate of picks by the model's probability band (for the report's 'how this model has done')."""
    p = np.asarray(p, float); y = np.asarray(y, float)
    out = []
    for lo, hi in zip(edges[:-1], edges[1:]):
        m = (p >= lo) & (p < hi)
        if m.sum():
            out.append(dict(lo=lo, hi=hi, n=int(m.sum()), pred=round(float(p[m].mean()), 3), hit=round(float(y[m].mean()), 3)))
    return out


def load_cal(name: str) -> dict:
    f = CAL / f"{name}.json"
    return json.loads(f.read_text()) if f.exists() else {}


def save_cal(name: str, obj: dict):
    CAL.mkdir(parents=True, exist_ok=True)
    (CAL / f"{name}.json").write_text(json.dumps(obj, indent=1, default=float))


# ---------------------------------------------------------------- verdict
@dataclass
class Check:
    level: str      # "ok" | "warn" | "fail"
    text: str


@dataclass
class Verdict:
    sport: str
    pick: str                       # human description of the pick
    game: str                       # e.g. "CHI @ DET, Thu Nov 26 1:00 PM ET"
    p_win: float
    p_push: float = 0.0
    p_lose: float | None = None
    sections: list = field(default_factory=list)    # [(title, [(label, value), ...]), ...]
    checks: list = field(default_factory=list)      # [Check]
    model: str = ""                                 # one-paragraph model description
    record: dict = field(default_factory=dict)      # backtest summary for this market
    result: str | None = None                       # filled when the game is already final
    other_side: str = ""                            # name of the opposite pick, for the flip message
    market: float | None = None                     # the market's no-vig chance for the pick's side, when a price is known

    @property
    def p_decided(self) -> float:
        """Chance to win when it doesn't push."""
        lose = self.p_lose if self.p_lose is not None else 1 - self.p_win - self.p_push
        return self.p_win / max(self.p_win + lose, 1e-9)

    @property
    def real(self) -> float | None:
        """The honest chance: three parts books, one part model (pricing.blend). None without a book price."""
        if self.market is None:
            return None
        from .pricing import blend
        return blend(self.p_decided, self.market)

    @property
    def verdict(self) -> str:
        if any(c.level == "fail" for c in self.checks):
            return "NO"
        if self.market is None:
            return "YES" if self.p_decided >= YES_AT else "NO"
        return "YES" if self.p_decided >= MODEL_AT and self.market >= MARKET_AT else "NO"

    def headline(self) -> str:
        pd_, k = self.p_decided, self.market
        fails = [c.text for c in self.checks if c.level == "fail"]
        if fails:
            return f"NO: can't stand behind it ({fails[0]})"
        if k is None:
            if self.verdict == "YES":
                return (f"YES: the model gives it {pd_:.0%} (bar is {YES_AT:.0%}); no book price checked, so nothing confirms it "
                        "(on real book lines the model alone has been close to a coin flip)")
            if 1 - pd_ >= YES_AT and self.other_side:
                return f"NO: the model gives it {pd_:.0%}; it leans the other way ({self.other_side} {1 - pd_:.0%})"
            return f"NO: the model gives it {pd_:.0%} (bar is {YES_AT:.0%} with no book price)"
        r = f"real chance {self.real:.0%} (books {k:.0%}, model {pd_:.0%})"
        if self.verdict == "YES":
            return f"YES: {r}; both are at {MARKET_AT:.0%}+"
        if self.real <= 0.47 and self.other_side:
            return f"NO: {r}; it leans the other way ({self.other_side} {1 - self.real:.0%})"
        if k >= MARKET_AT:
            return f"NO: {r}; the books like it, our model doesn't, and sides like that have hit 48%"
        if pd_ >= YES_AT:
            return f"NO: {r}; only our model likes it, and its lone 60%+ calls have hit about 48% on real lines"
        return f"NO: {r}; a YES needs both at {MARKET_AT:.0%}+"

    def to_dict(self):
        return dict(sport=self.sport, pick=self.pick, game=self.game, verdict=self.verdict, headline=self.headline(),
                    p_win=self.p_win, p_push=self.p_push, p_decided=self.p_decided, market=self.market, real=self.real, sections=self.sections,
                    checks=[(c.level, c.text) for c in self.checks], model=self.model, record=self.record, result=self.result)
