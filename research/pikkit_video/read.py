"""read.py <part> ...: OCR of the strips into ocr.json: [part, top, bottom, left, right, text, score]."""
import json
import sys
from multiprocessing import Pool

import cv2

O = None


def init():
    global O
    from rapidocr_onnxruntime import RapidOCR
    O = RapidOCR(intra_op_num_threads=1)


def run(a):
    d, y = a
    im = cv2.imread(d + ".png")[y:y + 1000]
    r, _ = O(cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), box_thresh=.4, text_score=.3)
    return [(d, y + min(p[1] for p in b) / 2, y + max(p[1] for p in b) / 2, min(p[0] for p in b) / 2, max(p[0] for p in b) / 2, t, float(s)) for b, t, s in (r or [])]


if __name__ == "__main__":
    jobs = [(d, y) for d in sys.argv[1:] for y in range(0, cv2.imread(d + ".png").shape[0], 880)]
    with Pool(4, init) as p:
        R = [x for L in p.imap(run, jobs) for x in L]
    R.sort(key=lambda x: (sys.argv.index(x[0]), x[1]))
    keep = []
    for x in R:                  # the pieces overlap: the same text at the same spot counts once
        if not any(q[0] == x[0] and abs((q[1] + q[2]) - (x[1] + x[2])) < 12 and abs(q[3] - x[3]) < 25 for q in keep[-14:]):
            keep.append(x)
    json.dump(keep, open("ocr.json", "w"))
    print(len(jobs), "pieces,", len(keep), "texts")
