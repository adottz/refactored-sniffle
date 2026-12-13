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

// A step for an axis from zero to the top: 1, 2 or 5 times a power of ten, four or five steps.
function niceStep(max) {
  const raw = Math.max(max, 1e-6) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * p).find((st) => st >= raw) || 10 * p;
}

// The simulated market value after every entry, from where it started: a 2px line on an axis from
// zero, the peak as a yellow dot named above it when it is not the latest value, the latest value
// named at the end of the line. fmt writes a value as money.
export function valueChart(W, H, { points, fmt }) {
  const n = points.length;
  if (n < 2) return { svg: '', marks: [] };
  const max = Math.max(...points.map((p) => p.v));
  const step = niceStep(max);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const m = { l: 50, r: 64, t: 22, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const x = (i) => m.l + (iw * i) / (n - 1);
  const y = (v) => m.t + ih * (1 - v / top);
  const out = [];
  for (let v = 0; v <= top + step / 2; v += step) {
    out.push(`<line x1="${m.l}" x2="${m.l + iw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${v ? 'var(--line)' : 'var(--line2)'}" stroke-width="1"/>`);
    out.push(`<text x="${m.l - 8}" y="${(y(v) + 4).toFixed(1)}" font-size="13" fill="var(--muted)" text-anchor="end">${v ? esc(fmt(v)) : '0'}</text>`);
  }
  out.push(`<line class="xhair" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" stroke="var(--line2)" stroke-width="1" opacity="0"/>`);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  out.push(`<path d="${d}L${x(n - 1).toFixed(1)} ${y(0).toFixed(1)}L${x(0).toFixed(1)} ${y(0).toFixed(1)}Z" fill="var(--pitch-ink)" opacity=".08"/>`);
  out.push(`<path d="${d}" fill="none" stroke="var(--pitch-ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
  let pk = 0;
  points.forEach((p, i) => { if (p.v > points[pk].v) pk = i; });
  points.forEach((p, i) => {
    if (i === pk && pk !== n - 1) return;
    if (n <= 24 || i === n - 1) out.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" fill="var(--pitch-ink)" stroke="var(--card)" stroke-width="2"/>`);
  });
  if (pk !== n - 1) {
    const px = x(pk);
    const py = y(points[pk].v);
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="var(--kit)" stroke="var(--card)" stroke-width="2"/>`);
    const label = `Peak ${fmt(points[pk].v)}`;
    const half = label.length * 3.6;
    const lx = Math.max(m.l + half, Math.min(m.l + iw - half, px));
    out.push(`<text x="${lx.toFixed(1)}" y="${(py - 11).toFixed(1)}" font-size="13" font-weight="600" fill="var(--ink)" text-anchor="middle">${esc(label)}</text>`);
  }
  out.push('<circle class="hot" cx="0" cy="0" r="7" fill="none" stroke="var(--ink)" stroke-width="2" opacity="0"/>');
  const last = points[n - 1];
  out.push(`<text x="${m.l + iw + 8}" y="${(y(last.v) + 5).toFixed(1)}" font-size="15" font-weight="700" fill="var(--ink)">${esc(fmt(last.v))}</text>`);
  out.push(`<text x="${m.l}" y="${H - 6}" font-size="13" fill="var(--muted)">${esc(points[0].label)}</text>`);
  out.push(`<text x="${m.l + iw}" y="${H - 6}" font-size="13" fill="var(--muted)" text-anchor="end">${esc(last.label)}</text>`);
  const half = iw / (n - 1) / 2;
  return { svg: out.join(''), marks: points.map((p, i) => ({ x: x(i), y: y(p.v), x0: x(i) - half, x1: x(i) + half, tip: p.tip })) };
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
  cabinet: '<path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4c0 3 1.5 4.5 3.5 4.8M17 6h3c0 3-1.5 4.5-3.5 4.8M12 14v3M8 21h8l-1-4H9Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONS[k] || ''}</svg>`;

// Trophies for the cabinet shelf: a cup, a lidded European cup, a silver plate for a league title,
// a shield for a super cup, a star cup for a national team, a medal for an award, and a dashed
// outline for the space the next one goes in. Generic shapes, not the design of any real trophy.
const starPath = (cx, cy, r1, r2) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};
const PLINTH = (x, w) => `<rect class="w" x="${x}" y="68" width="${w}" height="10" rx="2"/><rect class="wp" x="${32 - 6.5}" y="71.5" width="13" height="3.5" rx="1"/>`;
const TROPHY_ART = {
  cup: `${PLINTH(16, 32)}<path class="g3" d="M22 68h20l-3-7H25z"/><rect class="g1" x="29" y="44" width="6" height="17"/><ellipse class="g3" cx="32" cy="50" rx="5" ry="2.4"/>`
    + '<path class="gs" d="M17 15c-10 0-10 17 3 19M47 15c10 0 10 17-3 19"/><path class="g1" d="M16 11h32v11c0 13-7 22-16 23-9-1-16-10-16-23z"/><rect class="g2" x="15" y="8.5" width="34" height="4" rx="2"/><path class="hl" d="M21.5 16c0 11 2.5 19 6.5 24"/>',
  big: '<rect class="w" x="13" y="67" width="38" height="11" rx="2"/><rect class="wp" x="25.5" y="71" width="13" height="3.5" rx="1"/><path class="g3" d="M20 67h24l-4-8H24z"/><rect class="g1" x="29" y="44" width="6" height="16"/><ellipse class="g3" cx="32" cy="49" rx="6" ry="2.6"/>'
    + '<path class="gs" d="M14 26c-11-1-10 16 6 15M50 26c11-1 10 16-6 15"/><path class="g1" d="M14 22h36c0 13-8 22-18 23-10-1-18-10-18-23z"/><path class="g2" d="M15 22c2-8 32-8 34 0z"/><rect class="g1" x="30.5" y="11" width="3" height="5"/><circle class="g1" cx="32" cy="10" r="3.5"/><path class="hl" d="M19 26c1 7 4 12 8 15"/>',
  plate: '<path class="s3" d="M25 78h14l-3-14h-8z"/><circle class="s1" cx="32" cy="38" r="27"/><circle class="ring" cx="32" cy="38" r="20"/><circle class="s2" cx="32" cy="38" r="8"/><path class="hls" d="M12 31a21 21 0 0 1 16-14"/>',
  shield: `${PLINTH(18, 28)}<rect class="s3" x="29" y="60" width="6" height="8"/><path class="s1" d="M14 10h36v24c0 17-9 26-18 31-9-5-18-14-18-31z"/><path class="ring" d="M19 15h26v19c0 13-7 20-13 24-6-4-13-11-13-24z"/><path class="g1" d="${starPath(32, 33, 9, 3.8)}"/>`,
  star: `${PLINTH(17, 30)}<path class="g3" d="M23 68h18l-3-8H26z"/><path class="g1" d="M29 60l1.5-17h3L35 60z"/><path class="g1" d="M17 10h30c0 19-6 31-15 34-9-3-15-15-15-34z"/><rect class="g2" x="16" y="7.5" width="32" height="4" rx="2"/><path class="g2" d="${starPath(32, 24, 7.5, 3.2)}"/><path class="hl" d="M21.5 15c.5 10 3 18 6 23"/>`,
  medal: `<path class="rb1" d="M21 8h9l7 28h-9z"/><path class="rb2" d="M43 8h-9l-7 28h9z"/><circle class="g1" cx="32" cy="57" r="19"/><circle class="ringg" cx="32" cy="57" r="14"/><path class="g2" d="${starPath(32, 57, 8, 3.4)}"/>`,
  ghost: '<path class="gh" d="M16 11h32v11c0 13-7 22-16 23-9-1-16-10-16-23zM17 15c-10 0-10 17 3 19M47 15c10 0 10 17-3 19M29 45v16h6V45M22 68h20l-3-7H25zM16 68h32v10H16z"/>',
};
export const TROPHY_SHAPES = Object.keys(TROPHY_ART);
export const trophyArt = (shape, size = 64) => `<svg class="ta" viewBox="0 0 64 80" width="${size}" height="${Math.round(size * 1.25)}" aria-hidden="true" focusable="false">${TROPHY_ART[shape] || TROPHY_ART.cup}</svg>`;
