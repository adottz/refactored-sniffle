// Drawings, all made from the career's own numbers: the home stadium (fame as a crowd that
// fills five tiers, one per fame stage), the fame chart, illustrative goal diagrams and the
// placeholder tiles for posts. Nothing here is match footage or tracking data.
import { esc } from './util.js';

function seeded(str) {
  let s = 0;
  for (const ch of String(str)) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  s = s || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const SHORT_STAGE = ['Prospect', 'Promising', 'Breakout', 'International', 'Superstar'];

// The stand: tier 1 at the bottom, tier 5 at the top. Seats in a tier light up as fame moves
// through that stage's range, from the middle of the stand outwards.
export function stadium(W, H, { fame, stages, seed }) {
  const rnd = seeded(seed || 'stand');
  const sky = Math.max(26, H * 0.12);
  const pitchH = Math.max(28, H * 0.14);
  const standTop = sky;
  const standBottom = H - pitchH;
  const tierH = (standBottom - standTop) / stages.length;
  const labelW = W < 420 ? 92 : 124;
  const out = [];
  out.push(`<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06140d"/><stop offset="1" stop-color="#0f3b27"/></linearGradient>
<radialGradient id="lampg"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient></defs>`);
  out.push(`<rect width="${W}" height="${H}" fill="url(#skyg)"/>`);
  // floodlight pylons
  for (const x of [W * 0.06, W * 0.94]) {
    out.push(`<rect x="${x - 2}" y="${sky * 0.35}" width="4" height="${standBottom - sky * 0.35}" fill="#08190f"/>`);
    out.push(`<circle cx="${x}" cy="${sky * 0.45}" r="${Math.max(18, W * 0.04)}" fill="url(#lampg)"/><rect x="${x - 9}" y="${sky * 0.35}" width="18" height="7" rx="2" fill="#f4f1dc"/>`);
  }
  for (let i = 0; i < stages.length; i++) {
    const st = stages[i];
    const next = stages[i + 1]?.min ?? 100;
    const frac = Math.max(0, Math.min(1, (fame - st.min) / (next - st.min)));
    const y1 = standBottom - (i + 1) * tierH;
    const inset = (stages.length - 1 - i) * W * 0.018 + W * 0.1;
    const x0 = inset;
    const x1 = W - inset;
    const current = fame >= st.min && fame < next;
    // tier body with a light front edge and a shadow plane
    out.push(`<path d="M${x0} ${y1 + tierH} L${x0 + 6} ${y1} L${x1 - 6} ${y1} L${x1} ${y1 + tierH} Z" fill="${i % 2 ? '#123726' : '#0f301f'}"/>`);
    out.push(`<rect x="${x0}" y="${y1 + tierH - 3}" width="${x1 - x0}" height="3" fill="#2b5a41"/>`);
    // label plate, its own clear space at the left of the tier
    const plateX = x0 + 6;
    const plateW = Math.min(labelW, (x1 - x0) * 0.4);
    out.push(`<rect x="${plateX}" y="${y1 + 4}" width="${plateW}" height="${tierH - 10}" rx="3" fill="${current ? '#f2c94c' : '#0a2216'}"/>`);
    const fs = Math.max(13, Math.min(15, tierH * 0.34));
    out.push(`<text x="${plateX + 8}" y="${y1 + tierH / 2 + fs * 0.35}" font-size="${fs}" font-weight="600" fill="${current ? '#0d1a13' : '#cfe0d5'}" font-family="Barlow Condensed, Arial Narrow, sans-serif">${i + 1} ${esc(SHORT_STAGE[i] || st.name)}</text>`);
    // seats
    const sx0 = plateX + plateW + 8;
    const sx1 = x1 - 10;
    const pitch = Math.max(7, Math.min(12, tierH / 3.3));
    const rows = Math.max(1, Math.floor((tierH - 8) / pitch));
    const cols = Math.max(1, Math.floor((sx1 - sx0) / pitch));
    const seats = [];
    const cx = (sx0 + sx1) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = sx0 + c * pitch + (r % 2 ? pitch / 2 : 0);
        if (x > sx1 - pitch * 0.6) continue;
        const y = y1 + 5 + r * pitch;
        seats.push({ x, y, k: Math.abs(x - cx) / (sx1 - sx0) + rnd() * 0.35 });
      }
    }
    const lit = Math.round(seats.length * frac);
    seats.slice().sort((a, b) => a.k - b.k).forEach((s, j) => { s.on = j < lit; });
    const sz = pitch * 0.62;
    out.push(seats.map((s) => `<rect x="${s.x.toFixed(1)}" y="${s.y.toFixed(1)}" width="${sz.toFixed(1)}" height="${(sz * 0.8).toFixed(1)}" rx="1.5" fill="${s.on ? (current ? '#f2c94c' : '#f4eccb') : '#1d4a33'}"/>`).join(''));
  }
  // pitch with mowing stripes
  const stripes = 9;
  for (let k = 0; k < stripes; k++) out.push(`<rect x="${(W / stripes) * k}" y="${standBottom}" width="${W / stripes + 1}" height="${pitchH}" fill="${k % 2 ? '#1f6b45' : '#24784e'}"/>`);
  out.push(`<rect x="0" y="${standBottom + 6}" width="${W}" height="2" fill="#e9f1ea" opacity=".85"/>`);
  return out.join('');
}

// Fame after every logged game and event, with the stage thresholds as quiet rules.
export function fameChart(W, H, { points, stages }) {
  if (points.length < 2) return '';
  // The right margin holds the stage names, the longest being "International 55".
  const m = { l: 8, r: W < 520 ? 110 : 132, t: 12, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const x = (i) => m.l + (iw * i) / (points.length - 1);
  const y = (v) => m.t + ih * (1 - v / 100);
  const out = [];
  stages.slice(1).forEach((st) => {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${y(st.min)}" y2="${y(st.min)}" stroke="var(--line)" stroke-dasharray="3 4"/>`);
    out.push(`<text x="${m.l + iw + 8}" y="${y(st.min) + 4}" font-size="13" fill="var(--muted)">${esc(SHORT_STAGE[st.id - 1])} ${st.min}</text>`);
  });
  let d = '';
  points.forEach((p, i) => { d += `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.fame).toFixed(1)}`; });
  const area = `${d}L${x(points.length - 1).toFixed(1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  out.push(`<path d="${area}" fill="var(--pitch)" opacity=".14"/>`);
  out.push(`<path d="${d}" fill="none" stroke="var(--pitch-ink)" stroke-width="2.5" stroke-linejoin="round"/>`);
  const last = points[points.length - 1];
  out.push(`<circle cx="${x(points.length - 1)}" cy="${y(last.fame)}" r="4.5" fill="var(--kit)" stroke="var(--pitch-ink)" stroke-width="2"/>`);
  const first = points[0];
  out.push(`<text x="${m.l}" y="${H - 6}" font-size="13" fill="var(--muted)">${esc(first.label)}</text>`);
  out.push(`<text x="${m.l + iw}" y="${H - 6}" font-size="13" fill="var(--muted)" text-anchor="end">${esc(last.label)}</text>`);
  return out.join('');
}

// The Stats charts. Each returns the SVG body and its marks: where each game (or season) sits, and
// the lines its tooltip shows (the page's hover layer moves the crosshair and the tooltip).

// Match ratings, one point per rated game: a 2px line, Player of the Match games as yellow dots,
// the average as a dashed reference line named at its end, the last rating at the end of the line.
export function ratingChart(W, H, { points, avg }) {
  const n = points.length;
  if (n < 2) return { svg: '', marks: [] };
  const lo = Math.max(0, Math.min(5, Math.floor(Math.min(...points.map((p) => p.v))) - 1));
  const hi = 10;
  const m = { l: 28, r: 74, t: 14, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const x = (i) => m.l + (iw * i) / (n - 1);
  const y = (v) => m.t + ih * (1 - (v - lo) / (hi - lo));
  const out = [];
  const step = ih / (hi - lo) < 20 ? 2 : 1;
  for (let v = hi; v >= lo; v -= step) {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`);
    out.push(`<text x="${m.l - 8}" y="${y(v) + 4}" font-size="13" fill="var(--muted)" text-anchor="end">${v}</text>`);
  }
  out.push(`<line class="xhair" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" stroke="var(--line2)" stroke-width="1" opacity="0"/>`);
  if (avg != null) {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 4"/>`);
  }
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  out.push(`<path d="${d}" fill="none" stroke="var(--pitch-ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
  points.forEach((p, i) => {
    if (p.motm) out.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="5" fill="var(--kit)" stroke="var(--card)" stroke-width="2"/>`);
    else if (n <= 24 || i === n - 1) out.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" fill="var(--pitch-ink)" stroke="var(--card)" stroke-width="2"/>`);
  });
  out.push('<circle class="hot" cx="0" cy="0" r="7" fill="none" stroke="var(--ink)" stroke-width="2" opacity="0"/>');
  // End labels: the last rating beside its point, the average beside its line; the last one
  // gives way when they would touch.
  const last = points[n - 1];
  const yl = y(last.v);
  const ya = avg != null ? y(avg) : null;
  if (ya != null) out.push(`<text x="${m.l + iw + 8}" y="${(ya + 4).toFixed(1)}" font-size="13" fill="var(--muted)">Avg ${avg.toFixed(2)}</text>`);
  if (ya == null || Math.abs(yl - ya) >= 16) out.push(`<text x="${m.l + iw + 8}" y="${(yl + 5).toFixed(1)}" font-size="15" font-weight="700" fill="var(--ink)">${last.v.toFixed(1)}</text>`);
  out.push(`<text x="${m.l}" y="${H - 6}" font-size="13" fill="var(--muted)">${esc(points[0].label)}</text>`);
  out.push(`<text x="${m.l + iw}" y="${H - 6}" font-size="13" fill="var(--muted)" text-anchor="end">${esc(last.label)}</text>`);
  const half = n > 1 ? iw / (n - 1) / 2 : iw / 2;
  return { svg: out.join(''), marks: points.map((p, i) => ({ x: x(i), y: y(p.v), x0: x(i) - half, x1: x(i) + half, tip: p.tip })) };
}

// A column with a 4px rounded data-end and a square foot on the baseline.
function column(x0, w, yb, yt, fill) {
  const h = yb - yt;
  if (h <= 0.5) return '';
  const r = Math.min(4, w / 2, h);
  return `<path d="M${x0.toFixed(1)} ${yb.toFixed(1)}V${(yt + r).toFixed(1)}A${r} ${r} 0 0 1 ${(x0 + r).toFixed(1)} ${yt.toFixed(1)}H${(x0 + w - r).toFixed(1)}A${r} ${r} 0 0 1 ${(x0 + w).toFixed(1)} ${(yt + r).toFixed(1)}V${yb.toFixed(1)}Z" fill="${fill}"/>`;
}

// Goals and assists stacked in one column per game (or season): goals on the baseline, assists on
// top after a 2px gap, columns at most 24px wide; the highest total is labelled on its cap.
export function contribChart(W, H, { bars }) {
  const n = bars.length;
  if (!n) return { svg: '', marks: [] };
  const max = Math.max(3, ...bars.map((b) => b.g + b.a));
  const m = { l: 28, r: 10, t: 20, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const band = iw / n;
  const bw = Math.max(2, Math.min(24, band * 0.7));
  const y = (v) => m.t + ih * (1 - v / max);
  const out = [];
  const step = Math.max(1, Math.ceil(max / 4));
  for (let v = 0; v <= max; v += step) {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? 'var(--line)' : 'var(--line2)'}" stroke-width="1"/>`);
    out.push(`<text x="${m.l - 8}" y="${y(v) + 4}" font-size="13" fill="var(--muted)" text-anchor="end">${v}</text>`);
  }
  out.push(`<rect class="hotband" x="0" y="${m.t}" width="0" height="${ih}" fill="var(--card2)" opacity="0"/>`);
  let top = -1;
  bars.forEach((b, i) => { if (top < 0 || b.g + b.a > bars[top].g + bars[top].a) top = i; });
  const marks = [];
  bars.forEach((b, i) => {
    const cx = m.l + band * (i + 0.5);
    const x0 = cx - bw / 2;
    const base = y(0);
    const yg = y(b.g);
    if (b.g && b.a) out.push(`<rect x="${x0.toFixed(1)}" y="${yg.toFixed(1)}" width="${bw.toFixed(1)}" height="${(base - yg).toFixed(1)}" fill="var(--c-goals)"/>`);
    else if (b.g) out.push(column(x0, bw, base, yg, 'var(--c-goals)'));
    if (b.a) out.push(column(x0, bw, b.g ? yg - 2 : base, y(b.g + b.a), 'var(--c-assists)'));
    marks.push({ x: cx, y: y(b.g + b.a), x0: m.l + band * i, x1: m.l + band * (i + 1), tip: b.tip });
  });
  const tb = bars[top];
  if (tb && tb.g + tb.a > 0) out.push(`<text x="${(m.l + band * (top + 0.5)).toFixed(1)}" y="${(y(tb.g + tb.a) - 6).toFixed(1)}" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">${tb.g + tb.a}</text>`);
  // Under the columns: every label when they fit, else the first and the last.
  const fits = band >= 44;
  bars.forEach((b, i) => {
    if (!fits && i !== 0 && i !== n - 1) return;
    const anchor = fits ? 'middle' : i === 0 ? 'start' : 'end';
    const tx = fits ? m.l + band * (i + 0.5) : i === 0 ? m.l : m.l + iw;
    out.push(`<text x="${tx.toFixed(1)}" y="${H - 6}" font-size="13" fill="var(--muted)" text-anchor="${anchor}">${esc(b.label)}</text>`);
  });
  return { svg: out.join(''), marks };
}

// A half pitch seen from above, goal at the top; the ball's route for the logged goal type.
export function goalDiagram(g) {
  const s = g.side === 'left' ? -1 : g.side === 'right' ? 1 : (g.seed || '').length % 2 ? 0.4 : -0.4;
  const gx = 160 + s * 9;
  const P = [];
  const route = [];
  const dash = [];
  const extra = [];
  const add = (pts, dashed = false) => (dashed ? dash : route).push(pts);
  switch (g.goalType) {
    case 'tap-in': add([[160 + s * 120, 28], [160 + s * 18, 34]], true); add([[160 + s * 18, 34], [gx, 8]]); break;
    case 'header': add([[160 + s * 130, 92], [160 + s * 70, 18], [160 + s * 14, 48]], true); add([[160 + s * 14, 48], [gx, 8]]); extra.push([160 + s * 14, 48]); break;
    case 'one-on-one': add([[160 + s * 40, 205], [160 + s * 22, 74]], true); add([[160 + s * 22, 74], [gx + s * 14, 8]]); break;
    case 'long-range': add([[160 + s * 55, 160], [160 + s * 26, 8]]); break;
    case 'volley': add([[160 + s * 120, 120], [160 + s * 80, 40], [160 + s * 36, 80]], true); add([[160 + s * 36, 80], [gx, 8]]); break;
    case 'solo': add([[160 + s * 90, 210], [160 + s * 40, 170], [160 + s * 75, 130], [160 + s * 25, 96], [160 + s * 18, 62]], true); add([[160 + s * 18, 62], [gx, 8]]); P.push([160 + s * 62, 150], [160 + s * 50, 112], [160 + s * 30, 78]); break;
    // The run in, then the chip itself, drawn over the keeper who has come off the line.
    case 'chip': add([[160 + s * 34, 160], [160 + s * 20, 92]], true); add([[160 + s * 20, 92], [gx, 8]]); P.push([160 + s * 13, 40]); break;
    case 'free-kick': add([[160 + s * 50, 130], [160 - s * 40, 40], [gx + s * 22, 8]]); for (let k = 0; k < 4; k++) P.push([160 + s * 32 + k * 7, 98]); break;
    case 'penalty': add([[160, 62], [gx + s * 22, 8]]); break;
    case 'rebound': add([[160 + s * 60, 112], [160, 16]]); add([[160, 16], [160 + s * 18, 38]], true); add([[160 + s * 18, 38], [gx, 8]]); P.push([160, 16]); break;
    case 'bicycle': add([[160 + s * 130, 100], [160 + s * 60, 10], [160 + s * 6, 56]], true); add([[160 + s * 6, 56], [gx, 8]]); extra.push([160 + s * 6, 56]); break;
    default: add([[160 + s * 34, 96], [gx, 8]]);
  }
  const path = (pts) => (pts.length === 3 ? `M${pts[0]} Q${pts[1]} ${pts[2]}` : `M${pts.map((p) => p.join(' ')).join(' L')}`);
  // Where the move starts and where the ball ends: every goal type draws at least one line.
  const lines = [...dash, ...route];
  const start = (dash[0] || route[0] || [[160, 96]])[0];
  const last = route[route.length - 1] || lines[lines.length - 1] || [[gx, 8]];
  const end = last[last.length - 1];
  return `<svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Illustrative diagram of a ${esc(g.goalType || 'goal')}">
<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#f2c94c"/></marker></defs>
${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="0" y="${k * 37}" width="320" height="37" fill="${k % 2 ? '#1f6b45' : '#24784e'}"/>`).join('')}
<g fill="none" stroke="#e9f1ea" stroke-width="2" opacity=".85"><rect x="1" y="1" width="318" height="218"/><rect x="66" y="1" width="188" height="86"/><rect x="118" y="1" width="84" height="30"/><path d="M128 87 A40 40 0 0 0 192 87"/></g>
<circle cx="160" cy="62" r="2.5" fill="#e9f1ea"/><rect x="138" y="0" width="44" height="6" fill="#e9f1ea"/>
${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#0d1a13" stroke="#e9f1ea" stroke-width="1.5"/>`).join('')}
${dash.map((pts) => `<path d="${path(pts)}" fill="none" stroke="#f4eccb" stroke-width="2.5" stroke-dasharray="5 5"/>`).join('')}
${route.map((pts) => `<path d="${path(pts)}" fill="none" stroke="#f2c94c" stroke-width="3.5" marker-end="url(#ah)"/>`).join('')}
${extra.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#f2c94c" stroke-width="2"/>`).join('')}
<circle cx="${start[0]}" cy="${start[1]}" r="5" fill="#fff" stroke="#0d1a13" stroke-width="1.5"/><circle cx="${end[0]}" cy="${end[1]}" r="3" fill="#fff"/>
</svg>`;
}

// Placeholder for a post's photo, clip or graphic: drawn, never a real image.
export function mediaTile(kind, seed) {
  const r = seeded(seed);
  const hue = ['#1f6b45', '#173b2a', '#2a5a7a', '#5a3a2a'][Math.floor(r() * 4)];
  const play = kind === 'video'
    ? '<circle cx="160" cy="90" r="26" fill="#0d1a13" opacity=".6"/><path d="M152 76 L174 90 L152 104 Z" fill="#fff"/>'
    : kind === 'graphic'
      ? [0, 1, 2, 3, 4, 5].map((k) => `<rect x="96" y="${40 + k * 18}" width="${128 - (k % 3) * 22}" height="8" rx="3" fill="#e9f1ea" opacity=".8"/>`).join('')
      : `<circle cx="${110 + r() * 100}" cy="70" r="16" fill="#e9f1ea" opacity=".85"/><path d="M60 180 Q160 ${90 + r() * 30} 260 180 Z" fill="#0d1a13" opacity=".45"/>`;
  const stack = kind === 'carousel' ? '<rect x="270" y="14" width="34" height="22" rx="4" fill="#0d1a13" opacity=".55"/><rect x="276" y="19" width="22" height="12" rx="2" fill="#fff" opacity=".8"/>' : '';
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="${hue}"/><path d="M0 130 L320 100 L320 180 L0 180Z" fill="#000" opacity=".18"/>${play}${stack}</svg>`;
}

export const ICONS = {
  home: '<path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  matchday: '<path d="M4 6h16M4 12h10M4 18h13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="19" cy="15" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
  shows: '<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 21h6M10 3l2 3 2-3" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  feed: '<path d="M4 5h16v10H9l-5 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  log: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v10M7 12h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  stats: '<path d="M4 20h16M7 20v-6M12 20V6M17 20v-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  media: '<path d="M5 4h11l3 3v13H5Z M8 10h8M8 14h8M8 18h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  career: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7" fill="none" stroke="currentColor" stroke-width="2"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.5 18.3h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONS[k] || ''}</svg>`;
