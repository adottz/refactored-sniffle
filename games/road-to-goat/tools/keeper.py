"""Renders the goalkeeper and the floodlit goal backdrop for the shooting screen.
Everything is computed (a small signed-distance ray marcher in numpy), so no photo of a real person is involved.
usage: python3 tools/keeper.py            writes img/gk-*.webp and img/goalbg.webp"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
N = 640; X0, X1, Y0, Y1 = -1.25, 1.25, -.12, 2.38

def cone(p, a, b, r1, r2):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; t = np.clip((p - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (r1 + (r2 - r1) * t)
def ell(p, c, r): c, r = np.array(c, float), np.array(r, float); q = (p - c); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9; return k0 * (k0 - 1) / k1
def smin(l, k):
    d = l[0]
    for e in l[1:]: h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h - k * h * (1 - h)
    return d
def glove(p, w, h, s):
    w, h = np.array(w, float), np.array(h, float); u = h - w; u /= np.linalg.norm(u); side = np.cross(u, [0, 0, 1.]); side /= np.linalg.norm(side); l = [cone(p, w, h, .05, .062), cone(p, h - side * .02, h + side * .02, .058, .058)]
    for i, k in enumerate((-1.5, -.5, .5, 1.5)): b = h + side * k * .031 + u * .035; l.append(cone(p, b, b + u * (.105 - .012 * abs(k)) + side * k * .02, .023, .019))
    l.append(cone(p, h - side * s * .05, h - side * s * .115 + u * .045, .025, .02)); return smin(l, .016)
POSE = {
  'ready': dict(hipL=(-.12,.86,-.04), kneeL=(-.31,.49,.12), ankL=(-.33,.10,-.03), hipR=(.12,.86,-.04), kneeR=(.31,.49,.12), ankR=(.33,.10,-.03), shL=(-.205,1.35,.03), elL=(-.43,1.14,.08), wrL=(-.60,1.27,.24), haL=(-.645,1.37,.28), shR=(.205,1.35,.03), elR=(.43,1.14,.08), wrR=(.60,1.27,.24), haR=(.645,1.37,.28), chest=(0,1.24,.02), waist=(0,.98,-.03), neck=(0,1.44,.04), head=(0,1.595,.10), toe=.17),
  'dive': dict(hipL=(-.11,.88,0), kneeL=(-.17,.47,-.04), ankL=(-.23,.07,-.10), hipR=(.12,.88,.02), kneeR=(.30,.66,.22), ankR=(.17,.33,.0), shL=(-.19,1.41,.03), elL=(-.27,1.70,.10), wrL=(-.20,1.95,.14), haL=(-.17,2.06,.15), shR=(.20,1.41,.02), elR=(.29,1.68,.08), wrR=(.19,1.91,.13), haR=(.14,2.02,.15), chest=(0,1.26,.02), waist=(0,1.0,0), neck=(0,1.47,.04), head=(.02,1.62,.11), toe=.12),
}
def field(P):
    v = lambda k: np.array(P[k], float); mir = lambda k: (k + 'L', k + 'R')
    def f(p):
        o = {}
        o['jersey'] = smin([cone(p * [1/1.22, 1, 1], v('waist') - [0, .03, 0], v('chest'), .142, .152), cone(p, v('shL'), v('shR'), .088, .088)] + sum([[cone(p, v('sh' + s), v('el' + s), .078, .058), cone(p, v('el' + s), v('wr' + s), .057, .043)] for s in 'LR'], []), .05)
        sh = []
        for s in 'LR': m = v('hip' + s) + (v('knee' + s) - v('hip' + s)) * .58; sh.append(cone(p, v('hip' + s), m, .118, .106))
        o['shorts'] = smin(sh + [cone(p, v('hipL') + [0, .05, 0], v('hipR') + [0, .05, 0], .125, .125)], .035)
        o['skin'] = smin(sum([[cone(p, v('hip' + s), v('knee' + s), .092, .06), cone(p, v('knee' + s), v('knee' + s) + (v('ank' + s) - v('knee' + s)) * .16, .061, .056)] for s in 'LR'], []) + [cone(p, v('neck') - [0, .05, .02], v('head') - [0, .06, .03], .056, .052)], .02)
        H = v('head'); face = smin([ell(p, H + [0, .012, -.012], (.083, .102, .096)), ell(p, H + [0, -.052, .018], (.055, .055, .062)), ell(p, H + [0, -.012, .082], (.012, .022, .018))], .025); o['skin'] = np.minimum(o['skin'], np.minimum(face, np.minimum(ell(p, H + [-.08, -.008, -.012], (.013, .026, .018)), ell(p, H + [.08, -.008, -.012], (.013, .026, .018)))))
        hr = smin([ell(p, H + [0, .042, -.022], (.093, .088, .103)), ell(p, H + [.012, .098, .04], (.078, .034, .056)), ell(p, H + [-.03, .088, .06], (.05, .026, .036))], .02); o['hair'] = np.maximum(hr, -(ell(p, H + [0, -.05, .10], (.079, .098, .085))))
        so = []
        for s in 'LR': k, a = v('knee' + s), v('ank' + s); m = k + (a - k) * .13; c = k + (a - k) * .4 - [0, 0, .015]; so += [cone(p, m, c, .061, .065), cone(p, c, a, .065, .043)]
        o['sock'] = smin(so, .015)
        o['boot'] = np.minimum(*[smin([cone(p, v('ank' + s) - [0, .03, .02], v('ank' + s) + [(-.035 if s == 'L' else .035), -.055, P['toe']], .05, .04), cone(p, v('ank' + s) + [0, .01, 0], v('ank' + s) - [0, .05, .01], .05, .046)], .03) for s in 'LR'])
        o['glove'] = np.minimum(glove(p, v('wrL'), v('haL'), 1), glove(p, v('wrR'), v('haR'), -1)); return o
    return f
rng = np.random.default_rng(4); W = rng.normal(size=(26, 3)) * np.array([13, 9, 13]); PH = rng.uniform(0, 6.28, 26)
def bump(p, a): g = np.cos(p @ W.T + PH) @ W / 26; return g * a
norm = lambda a: a / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9)
def render(pose, c):
    f = field(POSE[pose]); M = ['jersey', 'shorts', 'skin', 'hair', 'sock', 'boot', 'glove']; xs = X0 + (np.arange(N) + .5) / N * (X1 - X0); ys = Y1 - (np.arange(N) + .5) / N * (Y1 - Y0); gx, gy = np.meshgrid(xs, ys); P = np.stack([gx.ravel(), gy.ravel(), np.full(N * N, .75)], 1); alive = np.ones(N * N, bool); hit = np.zeros(N * N, bool); near = np.full(N * N, 9.)
    mn = lambda p: np.min(np.stack(list(f(p).values())), 0)
    for _ in range(64):
        i = np.nonzero(alive)[0]; 
        if not len(i): break
        d = mn(P[i]); near[i] = np.minimum(near[i], d); P[i, 2] -= np.maximum(d, .0015) * .82; h = d < .0016; hit[i[h]] = 1; alive[i[h]] = 0; alive[i[P[i, 2] < -.6]] = 0
    i = np.nonzero(hit)[0]; p = P[i]; e = .0022; n = norm(np.stack([mn(p + np.eye(3)[k] * e) - mn(p - np.eye(3)[k] * e) for k in range(3)], 1)); m = np.argmin(np.stack([f(p)[k] for k in M]), 0)
    cloth = np.isin(m, (0, 1)); nb = n.copy(); nb[cloth] = norm(n[cloth] - bump(p[cloth] * [2.1, 1.1, 2.1], .34) - bump(p[cloth][:, [1, 0, 2]] * [.8, 1.7, .9], .26)); nb[m == 4] = norm(n[m == 4] - bump(p[m == 4], .16)); nb[m == 3] = norm(n[m == 3] - bump(p[m == 3] * 3.2, .7)); nb[m == 6] = norm(n[m == 6] - bump(p[m == 6] * 2, .22))
    ao = np.ones(len(p)); 
    for q in (.03, .07, .14, .24): ao -= np.clip(q - mn(p + n * q), 0, 1) * (.75 / (1 + q * 6)) / q * .42
    ao = np.clip(ao, .18, 1); hexc = lambda h: np.array([int(h[j:j + 2], 16) / 255 for j in (1, 3, 5)]) ** 2.2; al = np.array([hexc(c[k]) for k in M])[m]
    # shirt detail: darker side panels and collar, a stripe on the socks, glove palms
    H = POSE[pose]; q = p - np.array(H['chest']); al[(m == 0) & (abs(p[:, 0]) > .125) & (abs(p[:, 0]) < .185) & (p[:, 1] < 1.24)] *= .5; al[(m == 0) & (np.linalg.norm(p - np.array(H['neck']) + [0, .015, 0], axis=1) < .105)] *= .4
    al[(m == 6) & (n[:, 2] < .45)] = hexc(c['trim']); eye = (m == 2) & (abs(p[:, 1] - H['head'][1] - .008) < .011) & (abs(abs(p[:, 0] - H['head'][0]) - .031) < .016) & (n[:, 2] > .3); al[eye] *= .16; br = (m == 2) & (abs(p[:, 1] - H['head'][1] - .03) < .006) & (abs(abs(p[:, 0] - H['head'][0]) - .032) < .022) & (n[:, 2] > .3); al[br] *= .2; mo = (m == 2) & (abs(p[:, 1] - H['head'][1] + .058) < .0045) & (abs(p[:, 0] - H['head'][0]) < .024) & (n[:, 2] > .3); al[mo] *= .45; bd = (m == 2) & (p[:, 1] < H['head'][1] - .035) & (p[:, 1] > H['head'][1] - .13); al[bd] = al[bd] * np.array([.62, .6, .62])
    L = [((-.45, .75, .62), (1.0, .97, .9), 1.22), ((.7, .55, .25), (.72, .84, 1.0), .6)]; col = al * (.16 + .16 * np.clip(nb[:, 1:2], 0, 1)) * ao[:, None] * np.array([.75, .9, 1.1]) + al * np.array([.12, .24, .1]) * np.clip(-nb[:, 1:2], 0, 1) * .5
    for d, lc, k in L:
        d = np.array(d) / np.linalg.norm(d); df = np.clip(nb @ d, 0, 1); s = np.ones(len(p)); t = .03
        for _ in range(9): s = np.minimum(s, np.clip(9 * mn(p + n * .012 + d * t) / t, 0, 1)); t += .055
        hv = d + np.array([0, 0, 1.]); hv /= np.linalg.norm(hv); gl = {0: 9, 1: 10, 2: 22, 3: 18, 4: 6, 5: 60, 6: 16}; sp = np.clip(nb @ hv, 0, 1) ** np.vectorize(gl.get)(m) * np.where(m == 5, .16, np.where(m == 2, .07, np.where(m == 3, .012, .008))); col += (al * df[:, None] + sp[:, None]) * np.array(lc) * k * (s * (.45 + .55 * ao))[:, None]
    rim = np.clip(1 - n[:, 2], 0, 1) ** 3.2 * np.clip(.25 + n[:, 1] * .9 + abs(n[:, 0]) * .35, 0, 1.2); col += rim[:, None] * np.array([.80, .92, 1.0]) * (.30 * np.where(m == 3, .25, 1))[:, None]
    col = np.clip(col, 0, None); col = col * 1.05; col = np.clip((col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14), 0, 1) ** (1 / 2.2); im = np.zeros((N * N, 4)); im[i, :3] = col; im[i, 3] = 1; im = im.reshape(N, N, 4)
    I = Image.fromarray((im * 255).astype('uint8'), 'RGBA'); a = np.array(I).astype(float); a[..., :3] *= a[..., 3:] / 255; a = np.array(Image.fromarray(a.astype('uint8'), 'RGBA').resize((420, 420), Image.LANCZOS)).astype(float); a[..., :3] = np.clip(a[..., :3] / np.maximum(a[..., 3:] / 255, .004), 0, 255); return Image.fromarray(a.astype('uint8'), 'RGBA')
LOOK = {'y': dict(jersey='#d8b400', shorts='#23262c', skin='#b97f58', hair='#17110d', sock='#d8b400', boot='#15161a', glove='#f1f2ee', trim='#e0502a'), 'k': dict(jersey='#23272f', shorts='#1b1e24', skin='#c58d66', hair='#2a1a10', sock='#23272f', boot='#e4e6e8', glove='#d9ff3a', trim='#20242a'), 'g': dict(jersey='#12a077', shorts='#0c5b45', skin='#8a5637', hair='#0d0a09', sock='#0f9d72', boot='#f0f0ee', glove='#ffffff', trim='#15161a')}
def backdrop():
    """The far stand out of our own tunnel picture, out of focus, over turf that is mown in bands."""
    w, h = 1000, 575; t = Image.open(os.path.join(OUT, 'tunnel.webp')).convert('RGB'); W0, H0 = t.size; s = t.crop((int(W0 * .2), int(H0 * .10), int(W0 * .8), int(H0 * .56))).resize((w, 440), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)); im = np.zeros((h, w, 3)); im[:440] = np.asarray(s, float) / 255; im = im ** 1.0 * 1.18; hy = 414; yy, xx = np.mgrid[hy:h, 0:w].astype(float); z = 900 / (yy - hy + 26); X = (xx - w / 2) * z / 300; r = np.random.default_rng(2); band = .5 + .5 * np.tanh(6 * np.sin(z * .82)); g = np.array([.105, .30, .115]) * (1 + .24 * band[..., None]); no = np.asarray(Image.fromarray((r.random((h - hy, w)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float) / 255; g = g * (.55 + .95 * no[..., None]); lite = np.exp(-((xx - w / 2) / 420) ** 2) * .55 + .62; g = g * lite[..., None]; fade = np.clip((yy - hy) / 16, 0, 1)[..., None]; im[hy:] = im[hy:] * (1 - fade) * .5 + g * (.5 + .5 * fade); ln = (abs(yy - 470) < 2.6)[..., None]; im[hy:] = np.where(ln, im[hy:] * .25 + .62, im[hy:]); return Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8'))
if __name__ == '__main__':
    backdrop().save(os.path.join(OUT, 'goalbg.webp'), quality=72, method=6)
    for k in (sys.argv[1:] or LOOK):
        for n, po in ((1, 'ready'), (2, 'dive')): render(po, LOOK[k]).save(os.path.join(OUT, f'gk-{k}{n}.webp'), quality=84, method=6)
