"""check.py <part>: is every band of every frame in the strip where the track says it is? Lists the heights where it isn't."""
import glob
import sys

import cv2

from common import TOP, Y0, Y1, track

for name in sys.argv[1:]:
    d, fr = track(name)
    mn, F = min(p for _, p in fr), sorted(glob.glob(d + "/*.jpg"))
    P, c, last = cv2.cvtColor(cv2.imread(name + ".png"), cv2.COLOR_BGR2GRAY)[:, 30:440], {}, None
    for i, p in fr:
        if last is not None and abs(p - last) < 25:
            continue
        last = p
        g, y = cv2.imread(F[i], 0)[Y0 + TOP:Y1, 30:440], p - mn + TOP
        for k in range(0, g.shape[0] - 15, 47):
            t = g[k:k + 95]
            if t.std() < 7 or t.shape[0] < 95:
                continue
            a = max(0, y + k - 8)
            if cv2.matchTemplate(P[a:y + k + 95 + 8], t, cv2.TM_CCOEFF_NORMED).max() < .55:
                c.setdefault(round((y + k) / 80) * 80, []).append(i)
                break
    print(name, "look at (height, frames, first, last):", [(k, len(v), v[0], v[-1]) for k, v in sorted(c.items())] or "nothing, it all fits")
