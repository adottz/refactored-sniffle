// The phone: texts, voice notes and missed calls from the people in the player's life, after
// every game and every piece of news. The chats newest first with what is new, one chat at a time
// with its quick replies, and the message requests from fans. Everyone in it is fictional, and
// every screen of it says so.
import { PHONE_NOTE, phoneUnread } from '../../engine/phone.js';
import { SIM } from '../../engine/labels.js';
import { esc, chips, compact, plural, fmtDate } from '../util.js';
import { avatar, bundleTitle, emptyState } from './common.js';

const DAY = 1440;
const pad2 = (n) => String(n).padStart(2, '0');
const minuteOf = (ts) => ((Math.round(ts) % DAY) + DAY) % DAY;
// The time on the phone's clock: "22:14".
export const clock = (ts) => `${pad2(Math.floor(minuteOf(ts) / 60))}:${pad2(minuteOf(ts) % 60)}`;
const dayNo = (ts) => Math.floor(Math.round(ts) / DAY);
const isoOfDay = (d) => new Date(d * DAY * 60000).toISOString().slice(0, 10);
const secsLabel = (s) => `${Math.floor(s / 60)}:${pad2(s % 60)}`;
const callsWord = (n) => (n > 1 ? `${n} missed calls` : 'Missed call');

// When a chat's last message came, the way a phone lists it: the time on the day of the newest
// message anywhere on the phone, "Yesterday", the weekday within the week, otherwise the date (with
// the year when it is another year's).
export function whenListed(ts, now) {
  const d = dayNo(ts);
  const n = dayNo(now);
  if (d === n) return clock(ts);
  if (n - d === 1) return 'Yesterday';
  if (n - d > 1 && n - d < 7) return fmtDate(isoOfDay(d), { weekday: 'short' });
  const iso = isoOfDay(d);
  return fmtDate(iso, iso.slice(0, 4) === isoOfDay(n).slice(0, 4) ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

// One line for a chat in the list: who said it in a group, and what it was.
export function previewOf(thread, x) {
  const body = x.kind === 'voice' ? `🎤 Voice note (${secsLabel(x.secs)})` : x.kind === 'missed' ? `📞 ${callsWord(x.calls)}` : x.text;
  const who = x.from === 'me' ? 'You: ' : thread.group && x.kind !== 'missed' ? `${x.who}: ` : '';
  return `${who}${body}`;
}

// The newest new message, for Home: "Family · Mum: …".
export function newestLine(n) {
  const body = n.kind === 'voice' ? `🎤 Voice note (${secsLabel(n.secs)})` : n.kind === 'missed' ? `📞 ${callsWord(n.calls)}` : n.text;
  return `${n.group ? `${n.threadName} · ${n.who}` : n.threadName}: ${body}`;
}

const newestTs = (phone) => phone.threads.reduce((t, x) => Math.max(t, x.last.ts), -Infinity);
const backBtn = '<button class="ph-back" data-act="ph-back"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Messages</span></button>';

// A voice note's waveform: bars drawn from the message, the same every time.
function wave(id, n = 30) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  const bars = [];
  for (let i = 0; i < n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const v = 0.3 + ((h % 1000) / 1000) * 0.7;
    const swell = 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / n);
    const ht = Math.max(3, Math.round(22 * v * swell));
    bars.push(`<rect x="${i * 4}" y="${(24 - ht) / 2}" width="2.2" height="${ht}" rx="1.1"/>`);
  }
  return `<svg class="vn-wave" viewBox="0 0 ${n * 4} 24" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">${bars.join('')}</svg>`;
}
const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// ---------------------------------------------------------------- the list

function listView(app, phone) {
  const un = phoneUnread(phone, app.state.settings?.phone);
  const now = newestTs(phone);
  const req = phone.requests;
  const rows = phone.threads.map((t) => {
    const n = un.byThread[t.id] || 0;
    return `<li><button class="ph-row${n ? ' new' : ''}" data-act="ph-open" data-id="${esc(t.id)}">
      <span class="ph-av" aria-hidden="true">${esc(t.avatar)}</span>
      <span class="ph-mid"><b>${esc(t.name)}</b><span class="ph-pre">${esc(previewOf(t, t.last))}</span></span>
      <span class="ph-end"><time>${esc(whenListed(t.last.ts, now))}</time>${n ? `<i class="ph-n">${n}<span class="vh"> new</span></i>` : ''}</span>
    </button></li>`;
  }).join('');
  const requests = req.count ? `<li><button class="ph-row" data-act="ph-requests">
      <span class="ph-av" aria-hidden="true">✉️</span>
      <span class="ph-mid"><b>Message requests</b><span class="ph-pre">${esc(compact(req.count))} from fans you don't follow</span></span>
      <span class="ph-end" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    </button></li>` : '';
  return `<section class="band narrow ph">
  <div class="ph-head">
    <div><p class="kicker">Your phone</p><h1>Messages</h1></div>
    ${un.total ? '<button class="btn ghost sm" data-act="ph-all-read">Mark all read</button>' : ''}
  </div>
  <p class="ph-sum">${un.total ? `<b>${esc(plural(un.total, 'new message'))}</b> in ${esc(plural(Object.keys(un.byThread).length, 'chat'))}.` : 'No new messages.'}</p>
  <p class="note">${chips([SIM])} ${esc(PHONE_NOTE)}</p>
  <ul class="ph-list" aria-label="Chats, newest first">${requests}${rows}</ul>
</section>`;
}

// ---------------------------------------------------------------- one chat

// The day's divider, and the game or news of that day, which opens its matchday.
// "Tue 12 Oct", with the year when it is another year's: "Sat 29 Aug 2026".
export function dayLabel(day, nowYear) {
  const year = day.slice(0, 4) === nowYear ? '' : ` ${day.slice(0, 4)}`;
  return `${fmtDate(day, { weekday: 'short' })} ${fmtDate(day, { day: 'numeric', month: 'short' })}${year}`;
}
function dayDivider(day, bundles, nowYear) {
  const label = dayLabel(day, nowYear);
  const links = bundles.map((b) => `<button class="ph-ctx" data-act="open-bundle" data-id="${esc(b.id)}">${esc(b.kind === 'match' ? `Matchday: ${bundleTitle(b)}` : bundleTitle(b))} ›</button>`).join('');
  return `<div class="ph-day"><span>${esc(label)}</span>${links}</div>`;
}

function bubble(t, x, cont) {
  if (x.kind === 'missed') {
    return `<p class="ph-call"><span>📞 ${esc(callsWord(x.calls))}${t.group ? ` from ${esc(x.who)}` : ''} · ${clock(x.ts)}</span></p>`;
  }
  const mine = x.from === 'me';
  const name = t.group && !mine && !cont ? `<b class="ph-who w-${esc(x.from)}">${esc(x.who)}</b>` : '';
  const time = `<time>${clock(x.ts)}${mine ? '<span class="ph-tick"> ✓✓<span class="vh"> read</span></span>' : ''}</time>`;
  const cls = `bub ${mine ? 'out' : 'in'}${cont ? ' cont' : ''}`;
  if (x.kind === 'voice') {
    return `<div class="${cls} voice">${name}<div class="vn"><span class="vn-mic">${MIC}</span>${wave(x.id)}<span class="vn-len"><span class="vh">Voice note, </span>${secsLabel(x.secs)}</span></div>
      <p class="vn-tx"><span class="vh">Transcript: </span>${esc(x.text)}${time}</p></div>`;
  }
  return `<div class="${cls}">${name}<p>${esc(x.text)}${time}</p></div>`;
}

function threadView(app, phone, t) {
  const ui = app.ui;
  const all = t.messages;
  const since = ui.phoneSince?.thread === t.id ? ui.phoneSince.ts : Infinity;
  const firstNew = all.findIndex((x) => x.from !== 'me' && x.ts > since);
  const newCount = firstNew < 0 ? 0 : all.filter((x) => x.from !== 'me' && x.ts > since).length;
  // The newest messages, and always back to the first new one.
  const limit = Math.max(ui.phoneLimit || 60, firstNew >= 0 ? all.length - firstNew + 6 : 0);
  const start = Math.max(0, all.length - limit);
  const byDate = new Map();
  for (const b of app.world.bundles) {
    if (!byDate.has(b.date)) byDate.set(b.date, []);
    byDate.get(b.date).push(b);
  }
  const nowYear = isoOfDay(dayNo(newestTs(phone))).slice(0, 4);
  const out = [];
  let prevDay = null;
  let prevFrom = null;
  let prevTs = -Infinity;
  all.slice(start).forEach((x, k) => {
    if (x.date !== prevDay) {
      out.push(dayDivider(x.date, byDate.get(x.date) || [], nowYear));
      prevDay = x.date;
      prevFrom = null;
    }
    if (start + k === firstNew) {
      out.push(`<p class="ph-new" id="ph-new"><span>${esc(plural(newCount, 'new message'))}</span></p>`);
      prevFrom = null;
    }
    // A run of messages from one person close together reads as one block.
    const cont = x.kind !== 'missed' && prevFrom === x.from && x.ts - prevTs <= 30;
    out.push(bubble(t, x, cont));
    prevFrom = x.kind === 'missed' ? null : x.from;
    prevTs = x.ts;
  });
  const about = t.reply && app.world.bundles.find((b) => b.id === t.reply.key.split(':')[0]);
  const replies = t.reply
    ? `<div class="ph-replies" role="group" aria-label="Quick replies"><p class="kicker">Reply</p>${t.reply.options.map((o) => `<button class="ph-opt" data-act="ph-reply" data-key="${esc(t.reply.key)}" data-i="${o.i}">${esc(o.text)}</button>`).join('')}
      <p class="note">Your reply stays on your phone, kept with ${about?.kind === 'event' ? 'this news' : 'this game'}.</p></div>`
    : '<p class="note ph-quiet">No reply waiting. New messages come after your next game or news.</p>';
  return `<section class="band narrow ph ph-thread">
  <div class="ph-bar">${backBtn}<span class="ph-av sm" aria-hidden="true">${esc(t.avatar)}</span><div class="ph-title"><h1>${esc(t.name)}</h1><span>${esc(t.about || '')}</span></div></div>
  <p class="note ph-fic">${chips(t.labels)} ${esc(PHONE_NOTE)}</p>
  ${start > 0 ? `<button class="btn ghost sm ph-more" data-act="ph-more">Show earlier messages (${start})</button>` : ''}
  <div class="ph-chat">${out.join('')}</div>
  ${replies}
  <div id="ph-end"></div>
</section>`;
}

// ---------------------------------------------------------------- message requests

function requestsView(phone) {
  const r = phone.requests;
  const now = newestTs(phone);
  const rows = r.items.map((x) => `<li class="ph-req">${avatar(x.user)}<div><b>${esc(x.user)}</b><p>${esc(x.text)}</p><small>${esc(whenListed(x.ts, Number.isFinite(now) ? Math.max(now, x.ts) : x.ts))}</small></div></li>`).join('');
  return `<section class="band narrow ph ph-thread">
  <div class="ph-bar">${backBtn}<span class="ph-av sm" aria-hidden="true">✉️</span><div class="ph-title"><h1>Message requests</h1><span>${esc(compact(r.count))} from fans you don't follow</span></div></div>
  <p class="note ph-fic">${chips([SIM])} Fictional fans, not real accounts. ${r.items.length ? `The newest ${esc(plural(r.items.length, 'message'))} are here; you don't answer requests.` : ''}</p>
  ${rows ? `<ul class="ph-reqs">${rows}</ul>` : '<p class="muted">No requests yet. Fans start writing in once people know your name.</p>'}
</section>`;
}

// ---------------------------------------------------------------- the screen

export function phoneView(app) {
  const phone = app.phone?.();
  if (!phone) {
    return `<section class="band narrow ph"><div class="panel" role="alert"><h2>The phone could not be drawn</h2><p>Your career is safe: nothing has been lost or changed. The rest of the app works as before.</p><button class="btn" data-act="tab" data-tab="home">Go to Home</button></div></section>`;
  }
  if (!phone.threads.length) {
    return `<section class="band narrow ph"><div class="ph-head"><div><p class="kicker">Your phone</p><h1>Messages</h1></div></div>
      ${emptyState('No messages yet', 'After your first logged game or news, your family, your best mate, your agent and more text you about it.', '<button class="btn" data-act="tab" data-tab="log" data-mode="match">Log a match</button>')}</section>`;
  }
  const id = app.ui.phoneThread;
  if (id === 'requests') return requestsView(phone);
  const t = id && phone.threads.find((x) => x.id === id);
  return t ? threadView(app, phone, t) : listView(app, phone);
}
