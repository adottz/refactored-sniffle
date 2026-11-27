"""Soccer player props are not modeled: the only free player-level feed with permission to read (the Fantasy Premier League API)
covers one league and has no shots, and FBref/Understat scraping is off-limits under the data rules."""


def check_prop(player, stat, side, line, date=None):
    raise SystemExit("Soccer player props (goalscorer, shots on target) aren't modeled: there's no permitted free player-level shot data. "
                     "Match markets (win, draw, double chance, handicap, totals, BTTS) are.")
