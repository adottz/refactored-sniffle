// A Season Wrapped card as a picture to share: 1080 by 1920 pixels, the shape of a phone story,
// with the same parts as the card on screen. The colours follow the tones in styles.css. Every
// picture says at the foot that it is a career simulation, so a copy shared on its own is never
// taken for real football news.
import { trophyShape } from './views/cabinet.js';

export const PIC_W = 1080;
export const PIC_H = 1920;
const W = PIC_W;
const H = PIC_H;
const X = 96;
const CW = W - 2 * X;
const TOP = 280;
const BOTTOM = 1700;
const COND = '"Barlow Condensed", "Arial Narrow", sans-serif';
const TEXT = 'Barlow, system-ui, -apple-system, "Segoe UI", sans-serif';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const LIGHT = { ink: '#ffffff', soft: 'rgba(255,255,255,0.8)', on: '#101010' };
export const TONES = {
  pitch: { ...LIGHT, from: '#0f5535', to: '#06180f', accent: '#7fd6a3' },
  kit: { from: '#f6d35e', to: '#e2a91c', ink: '#16120a', soft: 'rgba(22,18,10,0.8)', on: '#fff7e0', accent: '#16120a' },
  fire: { from: '#ff9a4d', to: '#ff4d2e', ink: '#1d0800', soft: 'rgba(29,8,0,0.82)', on: '#fff3ea', accent: '#1d0800' },
  night: { ...LIGHT, from: '#2c3194', to: '#0c0d33', accent: '#b9c0ff' },
  media: { ...LIGHT, from: '#c2256f', to: '#5c0d3a', accent: '#ffd1e6' },
  trouble: { ...LIGHT, from: '#b3261e', to: '#2a0806', accent: '#ffb4ab' },
  phone: { ...LIGHT, from: '#0d7d76', to: '#042a27', accent: '#99f6e4' },
  steel: { ...LIGHT, from: '#3d5a73', to: '#0e1924', accent: '#bfe0ff' },
  terrace: { ...LIGHT, from: '#8a1538', to: '#24050f', accent: '#ffc2d1' },
  gold: { radial: true, from: '#6b4e12', to: '#1a1405', ink: '#fff4cf', soft: 'rgba(255,244,207,0.82)', on: '#1a1405', accent: '#f2c94c' },
};

function setFont(ctx, f, spacing = 0) {
  ctx.font = f;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(spacing)}px`;
}

// Words into lines no wider than the width; a word longer than a line gets a line of its own.
export function wrapLines(ctx, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
  ctx.fill();
}

function background(ctx, tone) {
  if (tone.radial) {
    // radial-gradient(120% 70% at 50% 25%): an ellipse, drawn as a circle stretched sideways.
    ctx.fillStyle = tone.to;
    ctx.fillRect(0, 0, W, H);
    const cx = W * 0.5;
    const cy = H * 0.25;
    const rx = W * 1.2;
    const ry = H * 0.7;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / ry, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
    g.addColorStop(0, tone.from);
    g.addColorStop(0.7, tone.to);
    g.addColorStop(1, tone.to);
    ctx.fillStyle = g;
    ctx.fillRect((-cx * ry) / rx - 4, -cy - 4, (W * ry) / rx + 8, H + 8);
    ctx.restore();
  } else {
    // linear-gradient(160deg): from near the top left to near the bottom right.
    const a = (160 * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const half = (Math.abs(W * dx) + Math.abs(H * dy)) / 2;
    const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half);
    g.addColorStop(0, tone.from);
    g.addColorStop(1, tone.to);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // The two soft circles behind the card, as on screen.
  ctx.fillStyle = tone.ink;
  for (const [x, y, r, o] of [[942, 249, 609, 0.07], [55, 1699, 415, 0.06]]) {
    ctx.globalAlpha = o;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A line of text set in a box of height lh, its capitals centred in the box.
const baseline = (top, lh, size) => top + lh / 2 + size * 0.35;

// The card's parts as blocks, each with its height and how to draw it, at a scale (smaller when
// a card has a lot on it).
function blocks(ctx, c, tone, s) {
  const out = [];
  const add = (gap, h, draw) => out.push({ gap: out.length ? gap : 0, h, draw });
  // A string, or an array of lines (a chant) each wrapped on its own.
  const text = (str, { size, weight = 700, family = TEXT, color = tone.ink, lh = 1.25, spacing = 0, italic = false, width = CW, x = X, upper = false }) => {
    const f = `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
    setFont(ctx, f, spacing);
    const lines = (Array.isArray(str) ? str : [str]).flatMap((one) => wrapLines(ctx, upper ? String(one).toUpperCase() : one, width));
    const lineH = size * lh;
    return {
      h: lines.length * lineH,
      draw: (y) => {
        setFont(ctx, f, spacing);
        ctx.fillStyle = color;
        lines.forEach((ln, i) => ctx.fillText(ln, x, baseline(y + i * lineH, lineH, size), width));
      },
    };
  };

  const k = text(c.kicker, { size: 44 * s, color: tone.accent, spacing: 6 * s, upper: true });
  add(0, k.h, k.draw);

  if (c.big != null) {
    const big = String(c.big);
    let size = 380 * s;
    const min = 150 * s;
    setFont(ctx, `700 ${size}px ${COND}`);
    while (size > min && ctx.measureText(big).width > CW) {
      size = Math.max(min, size * 0.9);
      setFont(ctx, `700 ${size}px ${COND}`);
    }
    const lines = wrapLines(ctx, big, CW).slice(0, 3);
    // Figures and capitals stand about 0.74 of the type size above the line, so the block is no
    // taller than they are and the word under them sits close, as on screen.
    const lh = size * 0.86;
    const bigH = (lines.length - 1) * lh + size * 0.76;
    const unitSize = Math.max(56 * s, Math.min(96 * s, size * 0.3));
    const unitH = c.unit ? 18 * s + unitSize * 1.15 : 0;
    add(30 * s, bigH + unitH, (y) => {
      setFont(ctx, `700 ${size}px ${COND}`);
      ctx.fillStyle = tone.ink;
      lines.forEach((ln, i) => ctx.fillText(ln, X, y + i * lh + size * 0.74, CW));
      if (c.unit) {
        setFont(ctx, `700 ${unitSize}px ${COND}`);
        ctx.fillText(c.unit, X, baseline(y + bigH + 18 * s, unitSize * 1.15, unitSize), CW);
      }
    });
  }

  if (c.line) {
    const t = text(c.line, { size: 62 * s, lh: 1.25 });
    add(40 * s, t.h, t.draw);
  }

  if (c.bars?.length) {
    const max = Math.max(...c.bars.map((x) => x.n));
    const rowH = 64 * s;
    const gap = 14 * s;
    const labelW = 290 * s;
    const barX = X + labelW + 20 * s;
    const barMax = X + CW - 80 * s - barX;
    add(50 * s, c.bars.length * rowH + (c.bars.length - 1) * gap, (y) => {
      c.bars.forEach((b, i) => {
        const top = y + i * (rowH + gap);
        setFont(ctx, `600 ${42 * s}px ${TEXT}`);
        ctx.fillStyle = tone.ink;
        ctx.textAlign = 'left';
        ctx.fillText(b.label, X, baseline(top, rowH, 42 * s), labelW);
        const bh = 30 * s;
        roundRect(ctx, barX, top + (rowH - bh) / 2, Math.max(bh, (b.n / max) * barMax), bh, bh / 2);
        setFont(ctx, `700 ${48 * s}px ${TEXT}`);
        ctx.textAlign = 'right';
        ctx.fillText(String(b.n), X + CW, baseline(top, rowH, 48 * s));
        ctx.textAlign = 'left';
      });
    });
  }

  if (c.list?.length) {
    const iconW = 104 * s;
    const items = c.list.map((x) => {
      const icon = x.trophy ? (trophyShape(x.trophy) === 'medal' ? '🏅' : '🏆') : x.icon || '';
      const tx = icon ? X + iconW : X;
      const tw = icon ? CW - iconW : CW;
      const main = text(x.text, { size: 50 * s, lh: 1.2, x: tx, width: tw });
      const sub = x.sub ? text(x.sub, { size: 38 * s, weight: 500, color: tone.soft, lh: 1.3, x: tx, width: tw }) : null;
      return { icon, main, sub, h: main.h + (sub ? sub.h + 4 * s : 0) };
    });
    const gap = 30 * s;
    add(50 * s, items.reduce((n, it) => n + it.h, 0) + gap * (items.length - 1), (y) => {
      let top = y;
      for (const it of items) {
        if (it.icon) {
          setFont(ctx, `${64 * s}px ${EMOJI}`);
          ctx.fillStyle = tone.ink;
          ctx.fillText(it.icon, X, baseline(top, Math.min(it.h, 120 * s), 64 * s));
        }
        it.main.draw(top);
        if (it.sub) it.sub.draw(top + it.main.h + 4 * s);
        top += it.h + gap;
      }
    });
  }

  if (c.icons?.length) {
    const size = 72 * s;
    const gap = 16 * s;
    const per = Math.max(1, Math.floor((CW + gap) / (size + gap)));
    const rows = Math.ceil(c.icons.length / per);
    add(50 * s, rows * size + (rows - 1) * gap, (y) => {
      setFont(ctx, `${size}px ${EMOJI}`);
      ctx.fillStyle = tone.ink;
      c.icons.forEach((ic, i) => ctx.fillText(ic, X + (i % per) * (size + gap), baseline(y + Math.floor(i / per) * (size + gap), size, size)));
    });
  }

  if (c.quote) {
    const pad = 44 * s;
    const q = text(c.quote.lines || `“${c.quote.text}”`, { size: 54 * s, weight: 500, italic: true, lh: 1.3, x: X + pad, width: CW - 2 * pad });
    const tagSize = 28 * s;
    const tagH = 50 * s;
    add(50 * s, pad + q.h + 24 * s + tagH + pad, (y) => {
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      roundRect(ctx, X, y, CW, pad + q.h + 24 * s + tagH + pad, 36 * s);
      q.draw(y + pad);
      const label = String(c.quote.label).toUpperCase();
      setFont(ctx, `700 ${tagSize}px ${TEXT}`, 3 * s);
      const tw = ctx.measureText(label).width + 32 * s;
      const ty = y + pad + q.h + 24 * s;
      ctx.fillStyle = tone.ink;
      roundRect(ctx, X + pad, ty, tw, tagH, 10 * s);
      ctx.fillStyle = tone.on;
      ctx.fillText(label, X + pad + 16 * s, baseline(ty, tagH, tagSize));
    });
  }

  if (c.sub) {
    const t = text(c.sub, { size: 44 * s, weight: 500, color: tone.soft, lh: 1.4 });
    add(36 * s, t.h, t.draw);
  }
  if (c.note) {
    const t = text(c.note, { size: 42 * s, weight: 500, color: tone.soft, lh: 1.4 });
    add(56 * s, t.h, t.draw);
  }
  return out;
}

// Draws a card onto a 1080 by 1920 canvas context.
export function paintCard(ctx, c, { season = '', player = '' } = {}) {
  const tone = TONES[c.tone] || TONES.pitch;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  background(ctx, tone);

  // The top: whose season this is (the first card already says it in large type).
  if (c.kind !== 'intro') {
    setFont(ctx, `700 ${40}px ${TEXT}`, 5);
    ctx.fillStyle = tone.ink;
    const right = `${season} wrapped`.toUpperCase();
    const rw = ctx.measureText(right).width;
    ctx.textAlign = 'right';
    ctx.fillText(right, X + CW, 150);
    ctx.textAlign = 'left';
    ctx.fillStyle = tone.soft;
    ctx.fillText(String(player).toUpperCase(), X, 150, Math.max(120, CW - rw - 40));
  }

  // The card, centred in the space between the top and the foot, smaller if it would not fit.
  let s = 1;
  let parts = blocks(ctx, c, tone, s);
  let total = parts.reduce((n, p) => n + p.gap + p.h, 0);
  for (let i = 0; i < 4 && total > BOTTOM - TOP; i++) {
    s = Math.max(0.5, s * ((BOTTOM - TOP) / total) * 0.98);
    parts = blocks(ctx, c, tone, s);
    total = parts.reduce((n, p) => n + p.gap + p.h, 0);
  }
  let y = TOP + Math.max(0, (BOTTOM - TOP - total) / 2);
  for (const p of parts) {
    y += p.gap;
    p.draw(y);
    y += p.h;
  }

  // The foot: what this is.
  setFont(ctx, `700 ${30}px ${TEXT}`, 4);
  ctx.fillStyle = tone.ink;
  ctx.fillText('FC 26 CAREER COMPANION', X, 1800, CW);
  setFont(ctx, `500 ${30}px ${TEXT}`);
  ctx.fillStyle = tone.soft;
  ctx.fillText('A career simulation made from the games logged. Not real football news.', X, 1848, CW);
  return { scale: s, height: total };
}

const failed = () => Object.assign(new Error('The picture could not be drawn.'), { code: 'picture_failed' });

// The fonts the page already uses, loaded before drawing (a moment at most).
async function fontsReady() {
  if (!document.fonts?.load) return;
  const want = [`700 100px ${COND}`, `700 50px ${TEXT}`, `600 50px ${TEXT}`, `500 50px ${TEXT}`, `italic 500 50px ${TEXT}`];
  await Promise.race([Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 1500))]);
}

// The card as a PNG, ready for the downloads capability.
export async function cardPicture(c, opts) {
  await fontsReady();
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  if (!ctx) throw failed();
  try {
    paintCard(ctx, c, opts);
  } catch (e) {
    console.error(e);
    throw failed();
  }
  const blob = await new Promise((res) => {
    try { cv.toBlob(res, 'image/png'); } catch { res(null); }
  });
  if (!blob) throw failed();
  return blob;
}
