#!/usr/bin/env python3
"""Turns two night rooms into the same rooms in the morning: img/morn.webp (bedroom) and img/mornh.webp (hotel)."""
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = pathlib.Path(__file__).resolve().parent.parent / 'img'
def run(src, out, panes, beam, gam, lit):
    im = Image.open(D / src).convert('RGB'); w, h = im.size; a = np.asarray(im).astype(float) / 255; yy, xx = np.mgrid[0:h, 0:w]
    room = a ** gam * np.array([1.08, 1.0, .9]); lum = a.mean(2)
    m = Image.new('L', (w * 2, h * 2)); d = ImageDraw.Draw(m)
    for p in panes: d.polygon([(x * 2, y * 2) for x, y in p], fill=255)
    m = np.asarray(m.resize((w, h), Image.LANCZOS)).astype(float) / 255
    top, bot = min(y for p in panes for _, y in p), max(y for p in panes for _, y in p); t = np.clip((yy - top) / (bot - top), 0, 1)[..., None]
    sky = np.array([.62, .79, .93]) * (1 - t) + np.array([1, .88, .70]) * t; town = np.array([.50, .57, .68]) * (1 - t) + np.array([.76, .70, .66]) * t
    s = np.clip((lum - lit[0]) / (lit[1] - lit[0]), 0, 1)[..., None]; win = town * (1 - s) + sky * s
    b = Image.new('L', (w, h)); bd = ImageDraw.Draw(b)
    for p in beam: bd.polygon(p, fill=255)
    b = np.asarray(b.filter(ImageFilter.GaussianBlur(w * .018))).astype(float)[..., None] / 255
    room = room + b * np.array([.34, .25, .12]) * (.35 + room); g = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(w * .06)); g = np.asarray(g).astype(float)[..., None] / 255
    o = room * (1 - m[..., None]) + win * m[..., None]; o = o + g * (1 - m[..., None]) * np.array([.16, .13, .08]); Image.fromarray((np.clip(o, 0, 1) * 255).astype('uint8')).save(D / out, quality=80, method=6)
run('bedroom.webp', 'morn.webp', [[(283, 134), (428, 128), (428, 363), (283, 358)], [(440, 127), (604, 120), (601, 367), (440, 363)]], [[(330, 640), (470, 630), (560, 799), (300, 799)], [(60, 520), (170, 480), (215, 560), (90, 610)]], .56, (.12, .30))
run('hotel.webp', 'mornh.webp', [[(294, 34), (364, 38), (364, 187), (295, 187)]], [[(150, 215), (300, 205), (330, 290), (190, 300)], [(330, 330), (420, 320), (470, 420), (350, 440)]], .52, (.05, .13))
