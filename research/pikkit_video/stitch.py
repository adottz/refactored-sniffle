"""stitch.py <frames folder> [--part <name> <first frame> <last frame>]: how far the list has scrolled in every frame."""
import glob
import json
import sys

import cv2
import numpy as np

from common import X0, X1, Y0, Y1

d = sys.argv[1]
if "--part" in sys.argv:
    name, a, b = sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    t = json.load(open(d + ".json"))
    t["fr"] = [x for x in t["fr"] if a <= x[0] <= b]
    json.dump(t, open(name + ".json", "w"))
    sys.exit(print(name, len(t["fr"]), "frames"))

F = sorted(glob.glob(d + "/*.jpg"))
prev, pos, vel, gap, fr, log = None, 0, 0, 0, [], []
for i, f in enumerate(F):
    im = cv2.imread(f)
    head = im[110:155, 90:430]     # only frames that show the list's own header count
    if not (head.mean() > 28 and head.std() < 25 and im[60:95, 90:430].mean() < 22 and im[185:210, 400:560].max() > 150):
        gap, vel = gap + 1, 0
        continue
    g = cv2.cvtColor(im[Y0:Y1], cv2.COLOR_BGR2GRAY)[:, X0:X1].astype(np.float32)
    s = 0
    if prev is not None and np.abs(g - prev).mean() > .7:
        C = []
        for y in (15, 230, 440, 650):          # four bands vote on how far it moved; the speed so far breaks ties
            t = g[y:y + 230]
            if t.std() < 6:
                continue
            r = cv2.matchTemplate(prev, t, cv2.TM_CCOEFF_NORMED).ravel()
            off = np.arange(len(r)) - y
            q = r - np.abs(off - vel) * .0004
            k = int(q.argmax())
            C.append((float(q[k]), float(r[k]), int(off[k])))
        C.sort(reverse=True)
        if not C or C[0][1] < .7:
            log.append((i, "weak"))
            s = vel
        else:
            s = C[0][2]
            if sum(abs(c[2] - s) <= 3 for c in C) < 2:
                log.append((i, "alone", s))
    pos, vel = pos + s, s
    fr.append((i, int(pos), gap))
    gap, prev = 0, g
json.dump(dict(frames=d, fr=[(i, p) for i, p, _ in fr]), open(d + ".json", "w"))
P = [p for _, p, _ in fr]
print(d, len(F), "frames,", len(fr), "of the list, height", min(P), "to", max(P))
print("gaps (frame, how many):", [(i, g) for i, _, g in fr if g > 3], "| weak:", [x for x in log if x[1] == "weak"][:12], "| one band only:", [x for x in log if x[1] == "alone"][:12])
