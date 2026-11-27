"""Kickoff weather for NFL games: National Weather Service hourly forecast (api.weather.gov), Open-Meteo as a fallback.
Wind effects (fit on past seasons, see calibration/nfl_weather.json):
  totals: outdoor game with 10-19 mph wind at kickoff -> projected total shifts down (unders hit 55% vs 48% in calm games, 2006-2025)
  props:  outdoor game with 15+ mph wind -> passing and receiving yards scaled down
The backtests used the actual wind at kickoff; a forecast days ahead is less certain, and the report says how far ahead it is."""
from __future__ import annotations

import datetime as dt
import re

import pandas as pd

from ..common import get_json, load_cal, path

STADIUM = {
    "ARI": (33.528, -112.263, "retractable"), "ATL": (33.755, -84.401, "retractable"), "BAL": (39.278, -76.623, "outdoors"),
    "BUF": (42.774, -78.787, "outdoors"), "CAR": (35.226, -80.853, "outdoors"), "CHI": (41.862, -87.617, "outdoors"),
    "CIN": (39.096, -84.516, "outdoors"), "CLE": (41.506, -81.700, "outdoors"), "DAL": (32.747, -97.095, "retractable"),
    "DEN": (39.744, -105.020, "outdoors"), "DET": (42.340, -83.046, "dome"), "GB": (44.501, -88.062, "outdoors"),
    "HOU": (29.685, -95.411, "retractable"), "IND": (39.760, -86.164, "retractable"), "JAX": (30.324, -81.637, "outdoors"),
    "KC": (39.049, -94.484, "outdoors"), "LV": (36.091, -115.183, "dome"), "LAC": (33.954, -118.339, "dome"), "LA": (33.954, -118.339, "dome"),
    "MIA": (25.958, -80.239, "outdoors"), "MIN": (44.974, -93.258, "dome"), "NE": (42.091, -71.264, "outdoors"), "NO": (29.951, -90.081, "dome"),
    "NYG": (40.814, -74.075, "outdoors"), "NYJ": (40.814, -74.075, "outdoors"), "PHI": (39.901, -75.168, "outdoors"),
    "PIT": (40.447, -80.016, "outdoors"), "SF": (37.403, -121.970, "outdoors"), "SEA": (47.595, -122.332, "outdoors"),
    "TB": (27.976, -82.503, "outdoors"), "TEN": (36.167, -86.771, "outdoors"), "WAS": (38.908, -76.865, "outdoors"),
}


def roof_type(home, roof_field=None):
    r = str(roof_field) if roof_field is not None and not pd.isna(roof_field) else None
    if r in ("dome", "closed"):
        return "indoors"
    if r in ("outdoors", "open"):
        return "outdoors"
    t = STADIUM.get(home, (0, 0, "outdoors"))[2]
    return {"dome": "indoors", "retractable": "retractable (roof decision not known yet)"}.get(t, "outdoors")


def _mph(s):
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", str(s))]
    return sum(nums) / len(nums) if nums else None


def forecast(home, kickoff_et: pd.Timestamp):
    """dict(temp, wind, pop, text, source, hours_ahead) for the kickoff hour, or dict(error=...)."""
    if home not in STADIUM:
        return dict(error="no stadium coordinates")
    lat, lon, _ = STADIUM[home]
    hours = (kickoff_et - pd.Timestamp.now(tz="America/New_York")).total_seconds() / 3600
    try:
        pt = get_json(f"https://api.weather.gov/points/{lat},{lon}", path("weather", f"nws_point_{home}.json"), 24 * 30)
        url = pt["properties"]["forecastHourly"]
        js = get_json(url, path("weather", f"nws_hourly_{home}.json"), 1.0)
        for p in js["properties"]["periods"]:
            st = pd.Timestamp(p["startTime"]).tz_convert("America/New_York")
            if st <= kickoff_et < st + pd.Timedelta(hours=1):
                pop = (p.get("probabilityOfPrecipitation") or {}).get("value")
                return dict(temp=p.get("temperature"), wind=_mph(p.get("windSpeed")), wind_text=p.get("windSpeed"), pop=pop or 0,
                            text=p.get("shortForecast"), source="National Weather Service", hours_ahead=hours)
        return dict(error="kickoff is beyond the forecast window (about 6 days)" if hours > 140 else "kickoff hour not in the forecast")
    except Exception as e:
        return dict(error=f"forecast unavailable ({e.__class__.__name__})")


def rain_confirmed(wx):
    """Rain counts only close to kickoff: forecast within 6 hours, 70%+ chance, rain in the forecast text."""
    return bool(wx and not wx.get("error") and wx.get("hours_ahead", 99) <= 6 and (wx.get("pop") or 0) >= 70
                and re.search(r"rain|shower|storm|drizzle", str(wx.get("text")), re.I))


def rain_pending(wx):
    return bool(wx and not wx.get("error") and wx.get("hours_ahead", 0) > 6 and (wx.get("pop") or 0) >= 50
                and re.search(r"rain|shower|storm|drizzle", str(wx.get("text")), re.I))


def total_shift(wx, roof):
    """Points added to the projected total for wind and confirmed rain (negative), with the reasons."""
    cal = load_cal("nfl_weather"); c = cal.get("totals", {}); r = cal.get("rain", {}).get("totals", {})
    if not wx or wx.get("error") or roof != "outdoors" or wx.get("wind") is None:
        return 0.0, None
    shift, notes = 0.0, []
    if 10 <= wx["wind"] <= 19.5:
        shift += float(c.get("shift", -1.9))
        notes.append(f"{wx['wind']:.0f} mph forecast wind: since 2006, outdoor games with 10-19 mph at kickoff went under the "
                     f"closing total {c.get('under_rate', 0.553):.1%} of the time ({c.get('n', 1133):,} games) vs "
                     f"{c.get('calm_under_rate', 0.479):.1%} in calm games; total {c.get('shift', -1.9):+.1f}")
    rain_txt = (f"rain at kickoff went under the closing total {r.get('under_rate_2014_19', .582):.0%} ({r.get('n_2014_19', 67)} games, 2014-19) and "
                f"{r.get('under_rate_2020_25', .762):.0%} ({r.get('n_2020_25', 63)} games, 2020-25) vs {r.get('dry_under_rate', .512):.0%} dry")
    if rain_confirmed(wx):
        shift += float(r.get("shift", -3.0)); notes.append(f"rain expected at kickoff: {rain_txt}; total {r.get('shift', -3.0):+.1f}")
    elif rain_pending(wx):
        notes.append(f"rain in the forecast, not counted yet (counts within 6 hours of kickoff at 70%+): {rain_txt}")
    return shift, ("; ".join(notes) if notes else None)


def yards_factor(mk, wx, roof):
    cal = load_cal("nfl_weather"); c = cal.get("props", {})
    if not wx or wx.get("error") or roof != "outdoors" or wx.get("wind") is None:
        return 1.0, None
    f, notes = 1.0, []
    if wx["wind"] >= c.get("threshold_mph", 15) and (c.get(mk) or {}).get("factor"):
        f *= float(c[mk]["factor"])
        notes.append(f"{wx['wind']:.0f} mph forecast wind: in 2022-2025, {LAB[mk]} in 15+ mph outdoor games came in {1 - c[mk]['raw']:.0%} under the "
                     f"engine's projection ({c[mk]['n_windy']} player-games); scaled x{c[mk]['factor']:.2f}")
    rp = cal.get("rain", {}).get("passyd", {})
    if mk == "passyd" and rain_confirmed(wx):
        f *= float(rp.get("factor", 0.95))
        notes.append(f"rain expected at kickoff: passing yards in rain came in {1 - rp.get('raw', .903):.0%} under projection ({rp.get('n', 65)} QB-games); scaled x{rp.get('factor', .95):.2f}")
    elif mk == "passyd" and rain_pending(wx):
        notes.append("rain in the forecast, not counted yet (counts within 6 hours of kickoff at 70%+)")
    return f, ("; ".join(notes) if notes else None)


LAB = {"passyd": "passing yards", "recyd": "receiving yards"}


def describe(wx, roof):
    if roof != "outdoors":
        return roof
    if not wx or wx.get("error"):
        return f"outdoors; forecast: {wx.get('error') if wx else 'unavailable'}"
    ahead = wx["hours_ahead"]
    when = f"{ahead:.0f} hours before kickoff" if ahead < 48 else f"{ahead / 24:.1f} days before kickoff"
    return (f"outdoors; {wx['temp']}°F, wind {wx['wind_text']}, {wx['pop']}% chance of precipitation, {wx['text']} "
            f"({wx['source']}, forecast {when}; wind effects were measured on actual kickoff wind)")
