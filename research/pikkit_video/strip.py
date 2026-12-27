"""strip.py <part>: joins a part's frames into one long picture of the list, taking each row from the stillest frame that shows it."""
import glob
import sys

import cv2
import numpy as np

from common import TOP, W, X0, X1, Y0, Y1, track

for name in sys.argv[1:]:
    d, fr = track(name)
    F = sorted(glob.glob(d + "/*.jpg"))
    mn, mx = min(p for _, p in fr), max(p for _, p in fr)
    H = mx - mn + (Y1 - Y0)
    P, best, last = np.zeros((H, W, 3), np.uint8), np.full(H, 1e9), None
    speed = [abs(fr[min(i + 1, len(fr) - 1)][1] - fr[max(i - 1, 0)][1]) for i in range(len(fr))]
    for (i, p), v in zip(fr, speed):
        if p == last and v == 0:
            continue
        last = p
        im = cv2.imread(F[i])[Y0 + TOP:Y1]
        y, h = p - mn + TOP, im.shape[0]
        text = (im[:, X0:X1].max(axis=2) > 90).sum(axis=1)
        near = np.convolve((text > 3).astype(int), np.ones(23, int), "same")
        cost = v * 3 + np.abs(np.arange(h) - h / 2) * .02 + np.where(near == 0, 1000, 0)   # blank rows: Pikkit draws them late
        m = cost < best[y:y + h]
        P[y:y + h][m] = im[m]
        best[y:y + h][m] = cost[m]
    cv2.imwrite(name + ".png", P)
    print(name, P.shape, "biggest jump", max([abs(b[1] - a[1]) for a, b in zip(fr, fr[1:])] or [0]), "rows never seen", int((best > 1e8).sum()))
