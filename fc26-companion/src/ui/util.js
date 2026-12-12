// Small helpers for the page: escaping (every engine string can carry text the owner typed),
// number and date formatting, and the label chips.
import { FACT, SIM, RUMOR, ACCOUNT_FICTIONAL, ACCOUNT_SIM_POST, ACCOUNT_PLAYER, ACCOUNT_SIM_THREAD } from '../engine/labels.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function compact(n) {
  if (n == null || Number.isNaN(n)) return '–';
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}
export const signed = (n, f = compact) => (n > 0 ? `+${f(n)}` : n < 0 ? `−${f(-n)}` : '±0');

const utc = (d) => {
  const [y, m, dd] = String(d).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, dd || 1));
};
export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? utc(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts }) : '');
// A date from a source, shown only as precisely as the source gives it: "2026", "Jun 2026", "8 Dec 2026".
export const fmtKnown = (d) => {
  const s = String(d || '');
  if (/^\d{4}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) return fmtDate(s, { month: 'short', year: 'numeric' });
  return fmtDate(s);
};
export const fmtDay = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const shortDate = (d) => fmtDate(d, { day: 'numeric', month: 'short' });

// Today in the viewer's own time zone (never toISOString, which is UTC).
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const LABEL_CLASS = { [FACT]: 'fact', [SIM]: 'sim', [RUMOR]: 'rumor' };
export function chips(labels = []) {
  return [...new Set(labels)].map((l) => `<span class="tag ${LABEL_CLASS[l] || ''}">${esc(l)}</span>`).join('');
}
const ACCOUNT_CLASS = { [ACCOUNT_FICTIONAL]: 'fic', [ACCOUNT_SIM_POST]: 'off', [ACCOUNT_PLAYER]: 'you', [ACCOUNT_SIM_THREAD]: 'fic' };
export const accountChip = (label) => (label ? `<span class="acct ${ACCOUNT_CLASS[label] || ''}">${esc(label)}</span>` : '');

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function sourceLinks(ids, source) {
  const list = (ids || []).map(source).filter(Boolean);
  if (!list.length) return '';
  return `<ul class="srcs">${list.map((s) => `<li>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}<span>${esc(s.publisher || '')}${s.published ? `, ${esc(fmtKnown(s.published))}` : ''}</span></li>`).join('')}</ul>`;
}

export const PLATFORM_NAMES = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' };
