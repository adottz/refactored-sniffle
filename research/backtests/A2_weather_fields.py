"""A2 (data sources / weather): how complete are nflverse's numeric weather fields, and does the free-text `weather` string in
play-by-play fill the gaps? The system's weather backtests (pickcheck/calibration/nfl_weather.json) use the numeric kickoff wind
from nflverse. Here: per season, outdoor/open-roof games with a numeric wind vs a wind parsed from the text
("... Wind: SW 13 mph"), agreement where both exist, and how many 15+ mph games each version finds.
Run from the repo root: python research/backtests/A2_weather_fields.py -> research/backtests/A2_weather_fields.json"""
import json, re
import numpy as np, pandas as pd
DN = "data/nfl"
pat = re.compile(r"wind[:\s]+(?:[A-Za-z]{1,3}\s+)?(\d+)\s*mph", re.I)
calm = re.compile(r"wind[:\s]+calm", re.I)


def parse(s):
    if not isinstance(s, str):
        return np.nan
    m = pat.search(s)
    if m:
        return float(m.group(1))
    return 0.0 if calm.search(s) else np.nan


out = {}
for y in range(2014, 2027):
    p = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "season_type", "roof", "wind", "weather"])
    g = p[p.season_type == "REG"].drop_duplicates("game_id")
    g = g[g.roof.isin(["outdoors", "open"])].copy()
    g["wind_txt"] = g.weather.map(parse)
    both = g.dropna(subset=["wind", "wind_txt"])
    g["wind_best"] = g.wind.fillna(g.wind_txt)
    out[y] = dict(outdoor_games=int(len(g)), numeric_cov=round(float(g.wind.notna().mean()), 3),
                  text_cov=round(float(g.wind_txt.notna().mean()), 3), best_cov=round(float(g.wind_best.notna().mean()), 3),
                  exact_agree_where_both=round(float((both.wind == both.wind_txt).mean()), 3) if len(both) else None,
                  n_both=int(len(both)), mean_abs_diff=round(float((both.wind - both.wind_txt).abs().mean()), 2) if len(both) else None,
                  corr=round(float(both[["wind", "wind_txt"]].corr().iloc[0, 1]), 3) if len(both) > 5 else None, windy15_numeric=int((g.wind >= 15).sum()), windy15_best=int((g.wind_best >= 15).sum()))
    print(y, out[y], flush=True)
json.dump(out, open("research/backtests/A2_weather_fields.json", "w"), indent=1)
