#!/usr/bin/env python3
"""Packs the whole game (scripts, styles, pictures) into one HTML file: bundle.py <out.html>"""
import base64, json, pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent.parent
rd = lambda n: (D / n).read_text('utf8')
def swap(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)
def js(n):
    s = rd(n)
    if n == 'pics.js':
        s = swap(s, "'img/' + (PLACES[id]", "IMGU((PLACES[id]"); s = swap(s, ": fcB(id)) + '.webp'", ": fcB(id)))")
        s = swap(s, "i.src = 'img/' + n + '.webp'", "i.src = IMGU(n)")
    if n == 'face.js': s = swap(s, "faceImg('img/' + f + 'm.webp')", "faceImg(IMGU(f + 'm'))")
    return '<script>' + re.sub(r'</(script)', r'<\\/\1', s, flags=re.I).replace('<!--', '<\\!--') + '\n</script>'
pics = {p.stem: base64.b64encode(p.read_bytes()).decode() for p in sorted((D / 'img').glob('*.webp'))}
pre = '<script>const IMGB = ' + json.dumps(pics, separators=(',', ':')) + ''', IMGZ = {};
const IMGU = n => IMGZ[n] || (IMGB[n] ? IMGZ[n] = URL.createObjectURL(new Blob([Uint8Array.from(atob(IMGB[n]), c => c.charCodeAt(0))], { type: 'image/webp' })) : 'img/' + n + '.webp');
</script>'''
h = rd('index.html')
h = re.sub(r'<link rel="stylesheet" href="([\w.]+\.css)">', lambda m: '<style>' + rd(m[1]) + '</style>', h)
i = h.index('<script src=')
names = re.findall(r'<script src="([\w.]+)"></script>', h)
h = h[:i] + pre + ''.join(js(n) for n in names) + js('media.js') + h[h.rindex('</script>') + 9:]
pathlib.Path(sys.argv[1]).write_text(h, 'utf8'); print(len(names), 'scripts', len(pics), 'pictures', round(len(h) / 1e6, 1), 'MB')
