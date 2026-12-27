"""What Pikkit's settled list looks like in a recording 588 px wide (dark theme)."""
import json

W, Y0, Y1 = 588, 228, 1125        # picture width; the list sits between these rows (header above, tab bar below)
TOP = 22                          # rows under the header that are half covered: not used in the strip
X0, X1 = 20, 470                  # the text column; amounts and odds are to the right of X1


def track(name):
    d = json.load(open(name + ".json"))
    return d["frames"], d["fr"]
