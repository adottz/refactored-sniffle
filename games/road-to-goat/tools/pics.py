"""Cuts the generated picture sheets into the game's photos and prepares the shirts that get repainted in club colours.
usage: python tools/pics.py <folder with the source PNGs> [name ...]      writes img/*.webp"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

SRC = sys.argv[1]; ONLY = set(sys.argv[2:]); OUT = os.path.join(os.path.dirname(__file__), '..', 'img')
# sheet: three columns by two rows, left to right, top to bottom. None = not used (looks like a real person, or shows a real trophy or brand)
SHEETS = {
    'w1': ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'], 'w2': ['f8', 'f9', 'f10', 'f11', 'f12', 'f13'],
    'm1': ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'], 'm2': ['co2', 'co3', 'co4', 'g7', 'g8', 'g9'],
    'p1': ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'], 'p2': ['y7', 'y8', 'y9', 'y10', None, 'y11'],
    'par': ['mo1', 'mo2', 'mo3', 'da1', 'da2', 'mo4'], 'st': ['ag1', 'ag2', None, 'co1', 'jo1', 'ph1'],
    's1': ['tunnel', 'dressing', 'train', 'press', 'pent', 'dinner'], 's2': ['car', 'jet', 'court', 'physio', 'studio', 'party'],
    's3': ['gold', None, 'flares', 'kitchen', 'beach', 'street'], 's4': ['net', 'bench', 'bus', 'airport', 'papers', 'tv'],
    'it': ['cup', 'plate', 'medal', 'ride', 'watch', 'villa'],
}
BLUR = {'car': [(268, 330, 30), (180, 264, 16)], 'ride': [(394, 269, 13)]}   # car maker badges
def nostripes(im):      # plain sleeves on the old coach's tracksuit
    a = np.asarray(im).astype('float32'); m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for q in ([(410, 238), (300, 283), (200, 333), (90, 396), (0, 452), (0, 548), (100, 474), (250, 414), (424, 338)], [(1144, 206), (1250, 247), (1390, 312), (1506, 368), (1506, 486), (1390, 424), (1200, 336), (1108, 306)]): d.polygon([(x / 3, 260 + y / 3) for x, y in q], fill=255)
    lum = a.mean(2); m = nd.binary_dilation((np.asarray(m) > 128) & (lum > 58), iterations=1); k = nd.gaussian_filter(m.astype('float32'), .7)[..., None]; yy = np.mgrid[:a.shape[0], :a.shape[1]][0][..., None]
    f = np.array([27, 33, 50], 'float32') * (1 + (yy - 330) / 420) + np.random.default_rng(1).normal(0, 2.4, a.shape[:2] + (1,)); return Image.fromarray(np.clip(a * (1 - k) + f * k, 0, 255).astype('uint8'))
def noflag(im):         # the wall behind the producer without a flag
    a = np.asarray(im).astype('float32'); h, w = a.shape[:2]; yy, xx = np.mgrid[:h, :w]; hsv = np.asarray(im.convert('HSV')).astype('float32'); m = (xx > 395) & (yy < 185) & (hsv[..., 1] > 70) & (hsv[..., 2] > 58)
    m = nd.binary_closing(m, iterations=6); k = nd.gaussian_filter(nd.binary_dilation(m, iterations=3).astype('float32'), 2)[..., None]; g = a.mean(2, keepdims=True); return Image.fromarray(np.clip(a * (1 - k) + (g * [.42, .36, .32] + [10, 8, 7]) * k, 0, 255).astype('uint8'))
FIX = {'co4': nostripes, 'g7': noflag}
def rest(im, cx, cy, rx, ry, base, half, glow):   # a plain golden ball resting on its stone, so it is nobody's real trophy. base = top of the stone, half = half the width to repaint
    a = np.asarray(im).astype('float32'); h, w = a.shape[:2]; yy, xx = np.mgrid[:h, :w].astype('float32'); rng = np.random.default_rng(2); x0, x1, y0 = cx - half, cx + half, int(cy - ry - 8); n = x1 - x0; t = np.linspace(0, 1, n)[:, None]
    side = lambda y: a[y - 3:y + 4, x0 - 12:x0].mean((0, 1)) * (1 - t) + a[y - 3:y + 4, x1:x1 + 12].mean((0, 1)) * t
    top = nd.gaussian_filter1d(a[y0 - 14:y0, x0:x1].mean(0), 5, axis=0) - side(y0); b = a.copy(); H = base - y0; win = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / 26, 0, 1)[:, None]
    for y in range(y0, base): b[y, x0:x1] = side(y) + top * win * np.exp(-(y - y0) / (H * .55))
    b[y0:base, x0:x1] = nd.gaussian_filter(b[y0:base, x0:x1], (5, 2, 0)) + rng.normal(0, 1.8, (base - y0, n, 1)); s = np.clip(np.minimum(np.minimum(xx - x0, x1 - xx) / 18, np.minimum((yy - y0) / 10, base + .5 - yy)), 0, 1)[..., None]; o = a * (1 - s) + b * s
    d = int(round(base - 1 - cy - ry)); e = np.hypot((xx - cx) / rx, (yy - cy - d) / ry); m = np.clip((1 - e) * rx + .5, 0, 1)[..., None]; g = np.exp(-np.maximum(0, e - 1) * 2.6)[..., None] * np.array(glow) * (yy < base)[..., None]
    sh = np.exp(-(((xx - cx) / (rx * .62)) ** 2 + ((yy - base - 1) / 7) ** 2))[..., None] * (yy >= base)[..., None]; o = np.clip(o + g, 0, 255) * (1 - .8 * sh); low = np.clip(((yy - cy - d) / ry - .52) / .5, 0, 1)[..., None]
    ball = np.roll(a, d, 0); lum = ball.mean(2, keepdims=True); smooth = nd.gaussian_filter(ball, (4, 4, 0)); ball = ball * (1 - low) + smooth * low * .5; return Image.fromarray(np.clip(o * (1 - m) + ball * m, 0, 255).astype('uint8'))
FIX['gold'] = lambda im: rest(im, 252, 212, 74, 72, 338, 104, [26, 18, 7])
plinth = lambda im: rest(im, 512, 219, 117, 108, 418, 150, [46, 32, 11])
def save(im, name, q=80): im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6)

for sheet, names in SHEETS.items():
    p = os.path.join(SRC, sheet + '.png')
    if (ONLY and sheet not in ONLY) or not os.path.exists(p): continue
    im = Image.open(p).convert('RGB'); w, h = im.width / 3, im.height / 2
    for i, n in enumerate(names):
        if not n: continue
        x, y = (i % 3) * w, (i // 3) * h; c = im.crop((round(x + 5), round(y + 5), round(x + w - 5), round(y + h - 5)))
        for bx, by, r in BLUR.get(n, []):
            m = Image.new('L', c.size, 0); a = np.zeros((c.height, c.width)); yy, xx = np.ogrid[:c.height, :c.width]; a[(xx - bx) ** 2 + (yy - by) ** 2 < r * r] = 255
            m = Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(3)); c = Image.composite(c.filter(ImageFilter.GaussianBlur(11)), c, m)
        if n in FIX: c = FIX[n](c)
        save(c, n, 80)
for a, b in [('valeria', 'f7')]:
    p = os.path.join(SRC, a + '.png')
    if os.path.exists(p) and (not ONLY or a in ONLY): save(Image.open(p).convert('RGB').crop((40, 60, 720, 740)).resize((512, 512), Image.LANCZOS), b)
p = os.path.join(SRC, 'title.png')
if os.path.exists(p) and (not ONLY or 'title' in ONLY): save(plinth(Image.open(p).convert('RGB')).resize((860, 1290), Image.LANCZOS), 'title', 82)

# Shirts: keyed colour -> a grey shading layer with alpha. Skin in the marked boxes gets the same treatment, so it can match the chosen face.
def keyed(name, magenta, crop, size, skin):
    p = os.path.join(SRC, name + '.png')
    if not os.path.exists(p) or (ONLY and name not in ONLY): return
    im = np.asarray(Image.open(p).convert('RGB')).astype('float32'); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    if magenta: a = np.clip(((r - g) / (r + 8) - .3) / .22, 0, 1) * np.clip((b - g + 2) / 8, 0, 1) * (r > 38); sh = r
    else: a = np.clip((g - np.maximum(r, b) - 14) / 30, 0, 1); sh = g
    lab, n = nd.label(a > .5); keep = np.zeros_like(a, bool)          # only the big connected pieces are clothing
    for i, c in enumerate(np.bincount(lab.ravel())[1:], 1):
        if c > 900: keep |= lab == i
    keep = nd.binary_dilation(nd.binary_fill_holes(keep) if not magenta else nd.binary_closing(keep, iterations=2), iterations=2); a = a * keep
    solid = nd.binary_erosion(keep, iterations=5); a = np.where(solid, 1, a); a = nd.gaussian_filter(a, .7)
    top = np.percentile(sh[a > .9], 93); s = np.clip(sh / top, 0, 1.08) ** .92 * 238; s = np.clip(s, 0, 255)
    H, S, V = [np.asarray(x).astype('float32') for x in Image.fromarray(im.astype('uint8')).convert('HSV').split()]
    box = np.zeros_like(a, bool)
    for x0, y0, x1, y1 in skin: box[y0:y1, x0:x1] = True
    sk = ((H < 34) | (H > 250)) & (S > 62) & (V > 34) & box & (a < .3); sk = nd.binary_opening(sk, iterations=1); sk = nd.binary_closing(sk, iterations=5) & (a < .3)
    lab, n = nd.label(sk); cnt = np.bincount(lab.ravel()); sk = (cnt > 700)[lab] & (lab > 0); sa = nd.gaussian_filter(sk.astype('float32'), 1.1); lum = im @ np.array([.3, .59, .11], 'float32')
    lt = np.percentile(lum[sk], 90) if sk.any() else 200; ss = np.clip(lum / lt, 0, 1.15) * 218
    base = im.copy(); f = nd.gaussian_filter(np.where((a > .02)[..., None], 0, im), (6, 6, 0)); base = base * (1 - a[..., None]) + (f * .5) * a[..., None]
    near = nd.binary_dilation(keep, iterations=14)
    if magenta: ex = np.clip(np.minimum(base[..., 0], base[..., 2] * 1.6) - base[..., 1], 0, 255) * near * (base[..., 2] > base[..., 1] + 4); base[..., 0] -= ex; base[..., 2] -= ex * .6
    else: base[..., 1] -= np.clip(base[..., 1] - np.maximum(base[..., 0], base[..., 2]), 0, 255) * near
    out = lambda arr, n, q: save(Image.fromarray(np.clip(arr, 0, 255).astype('uint8')).crop(crop).resize(size, Image.LANCZOS), n, q)
    out(base, name, 82); out(np.dstack([s, s, s, a * 255]), name + '-k', 84)
    if skin: out(np.dstack([ss, ss, ss, sa * 255]), name + '-s', 80)
    print(name, 'top', top, 'shirt px', int((a > .5).sum()), 'skin px', int(sk.sum()))
keyed('shirt', False, (112, 60, 912, 860), (640, 640), [])
keyed('arms', False, (0, 330, 1024, 1354), (860, 860), [(400, 540, 640, 720), (0, 770, 160, 925), (870, 790, 1024, 945)])
keyed('walk', False, (256, 60, 1280, 972), (864, 770), [(675, 220, 875, 365), (430, 590, 620, 1024), (930, 590, 1070, 1024)])
keyed('slide', True, (210, 60, 1290, 960), (900, 750), [(590, 230, 745, 365), (360, 300, 560, 540), (880, 280, 1100, 530), (560, 740, 700, 870), (900, 720, 1030, 900)])
