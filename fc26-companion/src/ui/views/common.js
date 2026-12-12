// Cards shared by several screens: posts, articles, interviews, episode transcripts, the
// scoreboard. Every card shows its labels, so a screenshot of one card still says what it is.
import { REG, person, source, outlet } from '../../engine/registry.js';
import { toneLabel, HEAT_WORDS } from '../../engine/interviews.js';
import { askerName, askerIsFictional, liveAskers } from '../../engine/ai.js';
import { listJoin } from '../../engine/util.js';
import { homeAway } from '../../engine/phrases.js';
import { result, compInfo } from '../../engine/career.js';
import { ACCOUNT_PLAYER, FACT, SIM_LIVE_NOTE, SIM_PANEL_LIVE_NOTE } from '../../engine/labels.js';
import { threadOf, canReplyTo, replySuggestions, REPLY_TONE_WORDS, REPLY_MAX } from '../../engine/threads.js';
import { esc, compact, chips, accountChip, fmtDay, shortDate, PLATFORM_NAMES, sourceLinks, plural } from '../util.js';
import { goalDiagram, mediaTile } from '../pictures.js';

const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

// A round picture for an account or a commenter: their initials on a colour drawn from the name
// (invented accounts have no real picture to show).
export function avatar(name, { you = false, sm = false } = {}) {
  const n = String(name || '?').trim() || '?';
  const words = n.split(/[\s_.\-]+/).filter(Boolean);
  const ini = n.startsWith('r/') ? 'r/' : words.length > 1 ? `${[...words[0]][0]}${[...words[1]][0]}` : [...n.replace(/[^\p{L}\p{N}]/gu, '') || '?'][0];
  let h = 2166136261;
  for (const ch of n) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return `<span class="av${sm ? ' sm' : ''}${you ? ' you' : ''}" style="--h:${h % 360}" aria-hidden="true">${esc(ini === 'r/' ? ini : ini.toUpperCase())}</span>`;
}
const ICONS = {
  replies: '<path d="M4 5h16v11H10l-6 4.5Z"/>',
  comments: '<path d="M4 5h16v11H10l-6 4.5Z"/>',
  reposts: '<path d="M4 9V7a2 2 0 0 1 2-2h12l-3-3M20 15v2a2 2 0 0 1-2 2H6l3 3"/>',
  likes: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>',
  upvotes: '<path d="M12 4 19.5 12H15v8H9v-8H4.5Z"/>',
  views: '<path d="M5 20v-8M10 20V5M15 20v-11M20 20v-6"/>',
};
// Engagement as each platform lays it out: icon and count, with the word for screen readers.
const METRIC_ORDER = { x: ['replies', 'reposts', 'likes', 'views'], instagram: ['likes', 'comments', 'views'], tiktok: ['views', 'likes', 'comments'], youtube: ['views', 'likes', 'comments'], reddit: ['likes', 'comments'] };
function metricsRow(p) {
  const m = p.metrics || {};
  const order = METRIC_ORDER[p.platform] || METRIC_ORDER.x;
  return order.filter((k) => m[k]).map((k) => {
    const word = k === 'likes' && p.platform === 'reddit' ? 'upvotes' : k;
    const icon = ICONS[word] || ICONS[k];
    return `<span class="m m-${word}" title="${esc(`${m[k].toLocaleString('en-GB')} ${word}`)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${icon}</svg>${esc(compact(m[k]))}<span class="vh"> ${word}</span></span>`;
  }).join('');
}
const REACH = { viral: 'it travelled well beyond your followers', high: 'more reach than usual for your following', normal: 'a normal reach for your following', low: 'less reach than usual for your following' };

export function speaker(who, app) {
  if (who === 'player') return { name: app.state.player.name, real: false, you: true };
  if (who === 'system') return { name: '', system: true };
  if (typeof who === 'string') {
    const p = person(who);
    return { name: p ? p.name : who, real: !!p, id: who };
  }
  if (who && who.fictional) return { name: who.fictional, fictional: true };
  return { name: '', system: true };
}

const BID_TITLE = { interest: 'interest reported', bid: 'bid made', rejected: 'bid rejected', accepted: 'bid accepted' };
export function bundleTitle(b) {
  if (b.kind === 'event') {
    const e = b.event;
    const t = { transfer: `Transfer to ${e.to?.short || ''}`, bid: `${e.club?.short || 'Club'}: ${BID_TITLE[e.status] || e.status}`, callup: e.team === 'u21' ? 'Under-21 call-up' : 'National team call-up', award: e.name || 'Award', trophy: e.name || 'Trophy won', injury: 'Injury', return: 'Back from injury', contract: 'New contract', sponsor: `Sponsor${e.brand ? `: ${e.brand}` : ''}`, captain: 'Named captain' };
    return t[e.type] || e.type;
  }
  const m = b.match;
  const ha = homeAway(m, b.club.short);
  return `${ha.home} ${ha.hs}-${ha.as} ${ha.away}`;
}

// The competition as a label: "Champions League", "LaLiga", "Competitive international".
const COMP_LABEL = { 'intl-friendly': 'International friendly', 'intl-comp': 'Competitive international', 'intl-tournament': 'International tournament', 'world-cup': 'World Cup', friendly: 'Club friendly' };
export function compLabel(m, club) {
  const ci = compInfo(m);
  if (ci.short) return ci.short;
  const lg = club?.league && club.league !== 'other' ? REG.leagues.get(club.league) : null;
  if (m.comp === 'league') return lg?.name || 'League';
  if (m.comp === 'cup') return lg?.cup || 'Cup';
  return COMP_LABEL[m.comp] || 'Match';
}

export function scoreboard(b) {
  const m = b.match;
  const ha = homeAway(m, b.club.short);
  const r = result(m);
  const comp = compLabel(m, b.playerClub);
  const bits = [];
  if (m.goals.length) bits.push(m.goals.length === 1 ? '1 goal' : m.goals.length === 3 ? 'hat-trick' : `${m.goals.length} goals`);
  if (m.assists.length) bits.push(m.assists.length === 1 ? '1 assist' : `${m.assists.length} assists`);
  if (m.rating != null) bits.push(`rated ${m.rating.toFixed(1)}`);
  if (m.motm) bits.push('Player of the Match');
  if (m.red) bits.push('sent off');
  if (!m.played) bits.push('did not play');
  else if (!m.started) bits.push(`on as a sub, ${m.minutes} min`);
  return `<div class="board r-${r}">
  <div class="board-meta">${esc(comp)}${m.stage ? ` · ${esc(m.stage)}` : ''} · ${esc(fmtDay(m.date))}</div>
  <div class="board-row"><span class="tm">${esc(ha.home)}</span><span class="sc">${ha.hs}<i>-</i>${ha.as}</span><span class="tm away">${esc(ha.away)}</span></div>
  ${ha.pens ? `<div class="board-meta">${ha.pens[0]}-${ha.pens[1]} on penalties</div>` : ''}
  <div class="board-you">${esc(bits.join(' · ') || 'Played')}</div>
</div>`;
}

// A post as its platform would show it. With `b` (the game or news it belongs to) it carries its
// thread: the replies under it, fans answering each other, the player's own replies with the
// answers to them, and Reply buttons. `fold` (Matchday's running order) folds the thread away.
export function postCard(p, app, { b = null, fold = false } = {}) {
  const a = p.account || {};
  const you = p.accountLabel === ACCOUNT_PLAYER || a.player;
  const handle = a.handle ? `<span class="handle">${esc(a.handle)}</span>` : '';
  const verified = a.official && a.handle ? '<span class="ver" title="Verified handle in the registry">Verified handle</span>' : '';
  const plat = PLATFORM_NAMES[p.platform] || p.platform;
  const media = p.media ? `<figure class="tile">${mediaTile(p.media.kind, p.id)}<figcaption>${esc(p.media.caption || p.media.kind)}</figcaption></figure>` : '';
  const viral = p.viral ? '<span class="viral">Going viral</span>' : '';
  const thread = b ? threadHtml(p, app, b, fold) : plainComments(p);
  const metrics = metricsRow(p);
  return `<article class="post p-${esc(p.platform)}${you ? ' mine' : ''}${p.viral ? ' is-viral' : ''}" id="post-${esc(p.id)}">
  <header>${avatar(a.name, { you })}<div class="who"><div class="who-1"><b class="acct-name">${esc(a.name || '')}</b>${handle}${verified}</div><div class="who-2"><span class="plat">${esc(plat)}</span>${accountChip(p.accountLabel)}${p.clock ? `<span class="met">${esc(p.clock)}</span>` : ''}</div></div></header>
  ${p.flair ? `<div class="flair">${esc(p.flair)}</div>` : ''}
  ${p.title ? `<h4>${esc(p.title)}</h4>` : ''}
  ${p.text ? `<p class="ptext" lang="${esc(p.lang || 'en')}">${esc(p.text)}</p>` : ''}
  ${p.translation ? `<p class="tr">Translation: ${esc(p.translation)}</p>` : ''}
  ${media}
  ${metrics ? `<div class="mets">${metrics}</div>` : ''}
  <footer>${chips(p.labels)}${viral}</footer>
  ${p.communityNote ? `<p class="note">${esc(p.communityNote)}</p>` : ''}
  ${you && p.followerGain != null ? `<p class="note">Your post: ${REACH[p.reach] || (p.viral ? REACH.viral : REACH.normal)}; +${compact(p.followerGain)} followers.</p>` : ''}
  ${thread}
</article>`;
}

// The first comments, as they were before threads (a post with no game to belong to).
function plainComments(p) {
  const list = (p.comments || []).slice(0, 3).map((c) => `<li class="cm">${avatar(c.user, { sm: true })}<div class="cm-c"><div class="cm-b"><div class="cm-h"><b>${esc(c.user)}</b></div><p>${esc(c.text)}</p></div></div></li>`).join('');
  return list ? `<ul class="cmts">${list}</ul>` : '';
}

const short = (t, n = 90) => (t.length > n ? `${t.slice(0, t.lastIndexOf(' ', n - 1) > 20 ? t.lastIndexOf(' ', n - 1) : n - 1)}…` : t);

// The reply box, under the post or under the comment being answered.
function replyBox(app, b, p, to) {
  const d = app.drafts.reply || {};
  const R = app.ai?.reply || {};
  const who = to ? to.user : p.account?.name || 'this post';
  const claude = !!app.ai?.fn;
  return `<form id="f-reply" class="reply-box">
    <label for="reply-text" class="lbl">Reply to ${esc(who)}</label>
    ${to?.text ? `<p class="quoted">${esc(short(to.text))}</p>` : ''}
    <textarea id="reply-text" name="text" rows="3" maxlength="${REPLY_MAX}" placeholder="Say what you want. People will react."${R.busy ? ' disabled' : ''}>${esc(d.text || '')}</textarea>
    <div class="suggest">${replySuggestions(p, b).map((x) => `<button type="button" class="chip" data-act="reply-chip" data-text="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <p class="note">Fans, rival supporters and the papers will react. Kind replies win people over; arguing online can become a story, and the club may step in.${claude ? ' Claude reads how your reply comes across and writes the answers to it: this uses your Claude usage.' : ''}</p>
    ${R.busy ? '<p class="busy" role="status">Posting your reply…</p>' : ''}
    ${app.ui.replyError ? `<p class="err" role="alert">${esc(app.ui.replyError)}</p>` : ''}
    <div class="actions">${R.busy ? '<button type="button" class="btn ghost" data-act="reply-stop">Stop</button>' : '<button class="btn" type="submit">Reply</button><button type="button" class="btn ghost" data-act="reply-cancel">Cancel</button>'}</div>
  </form>`;
}

function commentItem(c, ctx) {
  const { app, b, p, can } = ctx;
  const r = c.reply;
  const target = app.ui.replyTo;
  const confirm = r && app.ui.confirmReplyDel === r.id;
  const head = c.you
    ? `<b>You</b>${accountChip(ACCOUNT_PLAYER)}${c.lost && r?.toUser ? `<span class="re">Replying to ${esc(r.toUser)}</span>` : ''}`
    : `<b>${esc(c.user)}</b>${c.flair ? `<span class="fl">${esc(c.flair)}</span>` : ''}${c.back ? '<span class="re">answered you</span>' : ''}`;
  const pic = avatar(c.you ? app.state.player.name : c.user, { sm: true, you: !!c.you });
  const body = c.you && r?.deleted ? '<p class="gone">You deleted this reply. The screenshots are still out there.</p>' : `<p>${esc(c.text)}</p>`;
  const read = c.you && r ? `<span class="heat h${r.heat}">${esc(REPLY_TONE_WORDS[r.tone] || '')} · ${esc(HEAT_WORDS[r.heat])}</span>` : '';
  const act = [
    can && !(c.you && r?.deleted) && !c.you ? `<button class="rep" data-act="reply-open" data-bundle="${esc(b.id)}" data-post="${esc(p.id)}" data-to="${esc(c.id)}">Reply</button>` : '',
    c.you && r && !r.deleted ? `<button class="rep" data-act="reply-del" data-id="${esc(r.id)}">Delete</button>` : '',
  ].join('');
  const box = target && target.post === p.id && target.to === c.id ? replyBox(app, b, p, c) : '';
  const del = confirm ? `<div class="confirm" role="alert"><span>${r.heat >= 2 ? 'Delete it? People already have screenshots, so the reaction stays.' : 'Delete this reply?'}</span><button class="btn sm danger" data-act="reply-del" data-id="${esc(r.id)}" data-sure="1">Delete</button><button class="btn sm ghost" data-act="reply-keep">Keep it</button></div>` : '';
  const subs = (c.replies || []);
  const nested = subs.length ? (() => {
    const list = subs.map((x) => commentItem(x, ctx)).join('');
    // Long branches fold away unless the player is in them.
    if (subs.length <= 2 || c.open || c.you) return `<ul class="subs">${list}</ul>`;
    const key = `cm:${c.id}`;
    return `<details class="subs-d" data-id="${esc(key)}"${app.ui.open.has(key) ? ' open' : ''}><summary>View ${subs.length} replies</summary><ul class="subs">${list}</ul></details>`;
  })() : '';
  const likes = c.likes ? `<span class="m m-likes" title="${esc(`${c.likes.toLocaleString('en-GB')} likes`)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">${ICONS.likes}</svg>${esc(compact(c.likes))}<span class="vh"> likes</span></span>` : '';
  return `<li class="cm${c.you ? ' you' : ''}${c.back ? ' back' : ''}" id="cm-${esc(c.id)}">
    ${pic}<div class="cm-c">
    <div class="cm-b"><div class="cm-h">${head}</div>${body}</div>
    <div class="cm-m">${likes}${read}${act}</div>
    ${del}${box}${nested}
    </div>
  </li>`;
}

function threadHtml(p, app, b, compactView) {
  const can = canReplyTo(p);
  const mine = (app.state.replies || []).filter((r) => r.ref === b.id && r.post === p.id);
  const t = threadOf(app.state, b, p, mine);
  const ctx = { app, b, p, can };
  const target = app.ui.replyTo;
  const boxHere = target && target.post === p.id && !target.to;
  const top = t.comments;
  const replyBtn = can ? `<button class="rep main" data-act="reply-open" data-bundle="${esc(b.id)}" data-post="${esc(p.id)}">Reply</button>` : '';
  if (!top.length && !can) return '';
  const first = compactView ? 0 : 2;
  const shown = top.slice(0, first).map((c) => commentItem(c, ctx)).join('');
  const rest = top.slice(first);
  const key = `th:${p.id}`;
  const label = p.platform === 'reddit' || p.platform === 'youtube' || p.platform === 'instagram' || p.platform === 'tiktok' ? 'comments' : 'replies';
  const open = app.ui.open.has(key) || mine.length > 0 || !!(target && target.post === p.id && target.to);
  const word = rest.length === 1 ? label.replace(/s$/, '') : label;
  const more = rest.length ? `<details class="more-cm" data-id="${esc(key)}"${open ? ' open' : ''}><summary>${first ? `View ${rest.length} more ${word}` : `${rest.length} ${word}`}</summary><ul class="cmts">${rest.map((c) => commentItem(c, ctx)).join('')}</ul></details>` : '';
  return `<div class="thread">
    ${replyBtn ? `<div class="thread-bar">${replyBtn}</div>` : ''}
    ${boxHere ? replyBox(app, b, p, null) : ''}
    ${shown ? `<ul class="cmts">${shown}</ul>` : ''}
    ${more}
  </div>`;
}

export function articleCard(a, app, { full = true } = {}) {
  const by = a.byline ? person(a.byline)?.name : a.bylineLabel;
  const out = outlet(a.outlet);
  const rating = a.rating ? `<div class="rating"><b>${esc(a.rating.display)}</b><span>${esc(a.rating.text)}${a.rating.textEn ? ` <i>(${esc(a.rating.textEn)})</i>` : ''}</span><small>${esc(a.rating.explain || '')}</small></div>` : '';
  const kindName = { report: 'Match report', analysis: 'Analysis', frontpage: 'Front page', ratings: 'Player ratings', national: 'National press', feature: 'Feature', column: 'Column', transfer: 'Transfer report', opponent: "Opponent's paper", event: 'News', tabloid: 'Back page' }[a.kind] || 'Article';
  return `<article class="paper k-${esc(a.kind)}" id="art-${esc(a.id)}">
  <header><span class="outlet">${esc(a.outletName || out?.name || '')}${a.fictionalOutlet ? ' <i>(fictional paper)</i>' : ''}</span><span class="kind">${esc(kindName)}</span>${chips(a.labels)}</header>
  <h3 lang="${esc(a.lang || 'en')}">${esc(a.headline)}</h3>
  ${a.headlineEn && a.headlineEn !== a.headline ? `<p class="tr">${esc(a.headlineEn)}</p>` : ''}
  ${by ? `<p class="byline">By ${esc(by)}${a.byline ? ' <span>(real journalist; this piece is simulated)</span>' : ''}</p>` : ''}
  ${rating}
  ${full ? (a.body || []).map((t) => `<p>${esc(t)}</p>`).join('') : ''}
  ${a.why ? `<p class="why">${esc(a.why)}</p>` : ''}
  <p class="note">${esc(a.note || '')}${a.lang && a.lang !== 'en' && a.body?.length ? ' Body text shown in English.' : ''}</p>
</article>`;
}

// Who asked, for the screen: the real reporter's name, a fictional outlet (marked as one), the
// panellist on the UCL Today desk, or a plain "Reporter".
const askerLabel = (iv, by) => (askerIsFictional(iv, by) ? `${askerName(iv, by)} (fictional)` : askerName(iv, by));
const askerClass = (iv, by) => (askerIsFictional(iv, by) ? ' fx' : iv.kind === 'panel' ? ' desk' : '');
const qRow = (iv, t) => `<li class="lq${askerClass(iv, t.by)}"><span class="who">${esc(askerLabel(iv, t.by))}</span><p>${esc(t.q)}</p></li>`;
const PICK_NAME = (iv, tag) => (tag === 'ALL' ? 'all of them' : askerName(iv, tag));

// How a live interview ended, as the last lines of the chat.
function endRows(iv, end) {
  if (!end) return '';
  if (end.how === 'walkout') {
    return `${end.q ? qRow(iv, { q: end.q, by: end.by }) : ''}<li class="sys walk" role="status">${iv.kind === 'panel' ? 'You took your microphone off and walked off the set.' : 'You walked out without answering.'}</li>`;
  }
  if (end.how === 'officer') return `<li class="lq officer"><span class="who">Club press officer</span><p>${esc(end.line || 'That is enough for today. Thank you, everyone.')}</p></li>`;
  if (end.how === 'natural' && end.line) return `<li class="lq end${askerClass(iv, end.by)}"><span class="who">${esc(askerLabel(iv, end.by))}</span><p>${esc(end.line)}</p></li>`;
  return `<li class="sys">${end.how === 'player' ? 'You ended the interview there.' : 'The interview is over.'}</li>`;
}

// A live interview in progress: the questions, the player's answers, the box for the next one.
// There is no set number of questions: the interviewer follows up and ends it when it has run its
// course (engine/ai.js LIVE_PLAN), the press officer may step in, and the player may walk out.
function liveSession(iv, app) {
  const ai = app.ai;
  const s = app.drafts.live;
  const L = ai.live;
  const plan = ai.planFor(iv);
  const answered = s.turns.filter((t) => t.a).length;
  const last = s.turns[s.turns.length - 1];
  const waiting = !!last && !last.a && !s.end;
  const k = L.busy === 'ask' ? s.turns.length + 1 : Math.max(1, s.turns.length);
  const chat = s.turns.map((t) => `${qRow(iv, t)}${t.a ? `<li class="la"><span class="who">You</span><p>${esc(t.a)}</p></li>` : ''}`).join('');
  const many = liveAskers(iv).length > 0;
  const typingWho = iv.kind === 'panel' ? 'The desk' : many ? 'Reporters' : askerLabel(iv, null);
  const typing = L.busy === 'ask' ? `<li class="lq typing" role="status"><span class="who">${esc(typingWho)}</span><p>${s.turns.length ? 'Thinking about what you said…' : iv.kind === 'panel' ? 'Getting the desk ready for you…' : 'Reading up on your game…'}</p></li>` : '';
  const box = waiting && !L.busy && L.failed !== 'wrap' ? `<label for="live-answer" class="lbl">Your answer</label><textarea id="live-answer" rows="3" maxlength="600" placeholder="${iv.kind === 'panel' ? 'Say it like you are sitting on the desk with them' : 'Say it the way you would in front of the cameras'}">${esc(s.answer || '')}</textarea>` : '';
  const acts = [];
  if (L.busy) acts.push('<button type="button" class="btn ghost" data-act="live-stop">Stop</button>');
  else {
    if (box) acts.push('<button type="button" class="btn" data-act="live-send">Send answer</button>');
    if (L.failed === 'ask' || L.failed === 'stopped') {
      if (ai.fn) acts.push(`<button type="button" class="btn" data-act="live-next">${L.failed === 'stopped' ? 'Ask the question' : 'Try again'}</button>`);
      acts.push('<button type="button" class="btn ghost" data-act="live-planned">Use a planned question</button>');
    }
    if (L.failed === 'wrap') {
      if (ai.fn) acts.push('<button type="button" class="btn" data-act="live-finish">Try the write-up again</button>');
      acts.push('<button type="button" class="btn ghost" data-act="live-typed">Save my answers as typed</button>');
    } else if (answered && !s.end) acts.push('<button type="button" class="btn ghost" data-act="live-finish">Finish here</button>');
    if (box) acts.push(`<button type="button" class="btn walk" data-act="live-walk">${iv.kind === 'panel' ? 'Walk off the set' : 'Walk out'}</button>`);
    if (!s.end || L.failed) acts.push('<button type="button" class="btn ghost" data-act="live-cancel">Cancel</button>');
  }
  let confirm = '';
  if (L.confirm === 'cancel') confirm = '<p class="confirm" role="alert">Throw away your answers to this interview? <button type="button" class="btn sm danger" data-act="live-cancel" data-sure="1">Throw away</button> <button type="button" class="btn sm ghost" data-act="live-keep">Keep going</button></p>';
  if (L.confirm === 'walkout') confirm = `<p class="confirm" role="alert">${iv.kind === 'panel' ? 'Walk off the set, live on air?' : 'Walk out on this question?'} It will be news: the papers, the fans and the club will all react. <button type="button" class="btn sm danger" data-act="live-walk" data-sure="1">Walk out</button> <button type="button" class="btn sm ghost" data-act="live-keep">Stay and answer</button></p>`;
  const wrapNote = L.failed === 'wrap' && !L.error ? '<p class="err" role="alert">The write-up was stopped.</p>' : '';
  const hint = !answered && !s.end ? `<p class="muted small">No set number of questions: ${iv.kind === 'panel' ? 'the desk asks' : many ? 'the reporters ask' : 'the reporter asks'} at least ${plan.min}, usually about ${plan.usual}, and follows up on what you say.${many ? ' Some reporters are from fictional outlets, and their questions can be cheeky or silly.' : ''} Say anything: it has consequences.</p>` : '';
  return `<div class="live" id="live-panel">
  <p class="live-head"><b>${iv.kind === 'panel' ? 'Live on the desk' : 'Live interview'}</b><span>${L.busy === 'wrap' ? 'Writing it up' : s.end ? 'Over' : `Question ${k}`}</span></p>
  ${hint}
  <ol class="chat">${chat}${typing}${endRows(iv, s.end)}</ol>
  ${L.busy === 'wrap' ? '<p class="busy" role="status">Writing it up: the tone of each answer, how much noise it will make, and how the papers will quote you…</p>' : ''}
  ${box}
  ${L.error ? `<p class="err" role="alert">${esc(L.error)}${L.failed === 'wrap' ? ' Try again, or save your answers as you typed them (they then count with no tone).' : ''}</p>` : wrapNote}
  ${confirm || `<div class="actions">${acts.join('')}</div>`}
  <p class="note">${esc(iv.kind === 'panel' ? SIM_PANEL_LIVE_NOTE : SIM_LIVE_NOTE)} Nothing is saved until the interview is written up.</p>
</div>`;
}

// A live interview once saved: each question and who asked it, the answer as typed, its tone, how
// much noise it made and how it was quoted; how it ended; the favourite pick on the desk.
function liveTranscript(iv, app) {
  const confirming = app.ui.confirmLive === iv.id;
  const picked = Object.keys(app.state.choices?.[iv.id]?.answers || {}).length;
  const rows = iv.live.turns.map((t) => {
    const quoted = !t.quote ? '<small>Not quoted: the papers would not print this answer.</small>' : t.quote !== t.a ? `<small>Quoted as: “${esc(t.quote)}”</small>` : '';
    const tags = [t.tone ? toneLabel(t.tone) : '', t.funny ? 'Funny' : ''].filter(Boolean).map(esc).join(' · ');
    const heat = t.heat ? ` <span class="heat h${t.heat}">${esc(HEAT_WORDS[t.heat])}</span>` : '';
    return `${qRow(iv, t)}<li class="la${t.heat >= 2 ? ' hot' : ''}"><span class="who">You${tags ? ` · ${tags}` : ''}${heat}</span><p>${esc(t.a)}</p>${quoted}</li>`;
  }).join('');
  const pick = iv.pick ? `<p class="why">You picked ${esc(PICK_NAME(iv, iv.pick))} as your favourite on the desk.</p>` : '';
  const remove = confirming
    ? `<p class="confirm" role="alert">Remove your typed answers? ${picked ? 'The answers you picked before come back.' : 'The set questions come back.'} <button type="button" class="btn sm danger" data-act="live-remove" data-iv="${esc(iv.id)}">Remove</button> <button type="button" class="btn sm ghost" data-act="live-remove-keep">Keep</button></p>`
    : `<div class="actions"><button type="button" class="btn ghost sm" data-act="live-remove" data-iv="${esc(iv.id)}">Remove my answers</button></div>`;
  return `<ol class="chat done">${rows}${endRows(iv, iv.live.end)}</ol>${pick}${remove}`;
}

// The way in to a live interview, above the set answers.
function liveCta(iv, app) {
  const ai = app.ai;
  if (!ai?.canLive()) return '';
  const s = app.drafts.live;
  if (s && s.ivId !== iv.id) return `<div class="live-cta"><p>You have another live interview going.</p><button type="button" class="btn ghost sm" data-act="goto-iv" data-iv="${esc(s.ivId)}">Go back to it</button></div>`;
  const picked = Object.keys(app.state.choices?.[iv.id]?.answers || {}).length;
  const what = iv.kind === 'panel'
    ? 'Claude plays the UCL Today desk: they ask about your game, follow up, and want to know who your favourite is.'
    : liveAskers(iv).length
      ? 'Claude plays the reporters: real questions about your game, follow-ups on what you say, and now and then a cheeky or silly one from a fictional outlet.'
      : 'Claude plays the reporter: it asks about your real game and follows up on what you say.';
  return `<div class="live-cta">
  <div><b>${iv.kind === 'panel' ? 'Join the desk live' : 'Answer in your own words'}</b><p>${what} No set number of questions. Whatever you say has consequences: the papers, the fans and the club react, and you can walk out.</p></div>
  <button type="button" class="btn" data-act="live-start" data-iv="${esc(iv.id)}">${iv.kind === 'panel' ? 'Go on the desk' : 'Start the interview'}</button>
  <p class="muted small">Uses your own Claude usage, and the first time Claude asks you to allow it.${picked ? ' The answers you picked stay saved, and come back if you remove the typed ones.' : ''}</p>
</div>`;
}

export function interviewCard(iv, app) {
  const who = iv.interviewer ? person(iv.interviewer)?.name : iv.interviewerLabel;
  const answers = app.state.choices?.[iv.id]?.answers || {};
  const walked = iv.status === 'walked';
  const session = app.drafts?.live?.ivId === iv.id && app.ai;
  const live = !!iv.live && !session;
  const panelNames = (iv.panel || []).map((id) => person(id)?.name).filter(Boolean);
  // Before each set question: who asks it.
  const setAsker = (q) => (q.by ? askerLabel(iv, q.by) : iv.interviewer ? who : iv.kind === 'mixed' || iv.kind === 'presser' ? 'Reporters' : 'Reporter');
  const qs = iv.questions.filter((q) => !walked || q.gate).map((q) => {
    const picked = answers[q.id];
    const opts = q.options.map((o) => `<button type="button" class="opt t-${esc(o.tone)}${picked === o.id ? ' on' : ''}" data-act="answer" data-iv="${esc(iv.id)}" data-q="${esc(q.id)}" data-o="${esc(o.id)}" aria-pressed="${picked === o.id}">
      <span class="tone">${esc(toneLabel(o.tone))}</span><span>${esc(o.text)}</span></button>`).join('');
    return `<li class="q"><p class="qtext"><b>${esc(setAsker(q))}:</b> ${esc(q.text)}</p><div class="opts">${opts}</div></li>`;
  }).join('');
  const liveWalked = live && iv.live.end?.how === 'walkout';
  const status = session ? 'Live now' : liveWalked ? 'You walked out' : live ? 'Answered in your own words' : { pending: 'Waiting for your answers', partial: 'Partly answered', answered: 'Answered', walked: 'You walked through' }[iv.status] || iv.status;
  const fictional = liveAskers(iv).includes('TABLOID') ? ' Some questions come from The Late Whistle and Big Game Pod, fictional outlets.' : '';
  let asked;
  if (iv.kind === 'panel') asked = `With ${esc(listJoin(panelNames))} <span>(real presenters; ${session || live ? 'Claude wrote their questions live, and this conversation never happened' : 'this conversation is simulated'})</span>`;
  else if (session || live) asked = `Asked by ${esc(iv.interviewer ? who : iv.kind === 'mixed' || iv.kind === 'presser' ? 'reporters' : 'a reporter')}${iv.interviewer ? ' <span>(real journalist; Claude wrote these questions live, and they were never asked)</span>' : ''}${esc(fictional)}`;
  else asked = iv.interviewer ? `Asked by ${esc(who)} <span>(real journalist; these questions are simulated)</span>` : esc(who || 'Reporter not named');
  let body;
  if (session) body = liveSession(iv, app);
  else if (live) body = liveTranscript(iv, app);
  else {
    const cta = liveCta(iv, app);
    body = `${cta}${cta ? '<p class="or">Or pick from the set answers:</p>' : ''}<ol class="qs">${qs}</ol>
  ${walked ? '<p class="why">You walked through, so no questions were asked. Tap “Stop and talk” to change that.</p>' : ''}
  ${iv.pick ? `<p class="why">You picked ${esc(PICK_NAME(iv, iv.pick))} as your favourite on the desk.</p>` : ''}
  ${iv.quotes?.length ? `<p class="why">Quoted afterwards: “${esc(iv.quotes[0])}”</p>` : ''}`;
  }
  return `<article class="iv s-${esc(iv.status)}${session || live ? ' is-live' : ''}${iv.kind === 'panel' ? ' is-panel' : ''}" id="iv-${esc(iv.id)}">
  <header><span class="outlet">${esc(capFirst(iv.outletName || 'Interview'))}</span><span class="kind">${esc(status)}</span>${chips(iv.labels)}</header>
  <h3>${esc(iv.title)}</h3>
  <p class="byline">${asked}</p>
  ${body}
  <details class="basis"><summary>Why this interview happens</summary><p>${esc(iv.access || '')}</p>${sourceLinks(iv.sources, source)}</details>
  <p class="note">${esc(iv.note || '')}</p>
</article>`;
}

function graphicHtml(g, app) {
  if (!g) return '';
  if (g.kind === 'stats') {
    return `<div class="gfx stats"><div class="gfx-t">${esc(g.title)}</div>${g.rows.map(([k, v]) => `<div class="gfx-r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}${g.foot ? `<div class="gfx-f">${esc(g.foot)}</div>` : ''}</div>`;
  }
  if (g.kind === 'benchmark') {
    return `<div class="gfx bench"><div class="gfx-t">${esc(g.title)}</div><div class="scroll"><table><thead><tr><th>Player</th><th>Age</th><th>Match</th><th>Label</th></tr></thead><tbody>${g.rows.map((r) => `<tr class="${r.you ? 'you' : ''}"><td>${esc(r.name)}</td><td class="num">${esc(r.age)}</td><td>${esc(r.detail)}</td><td>${chips([r.label])}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  return '';
}

export function episodeView(ep, app, b) {
  const castNames = (ep.cast || []).map((id) => person(id)?.name).filter(Boolean);
  const prog = REG.programs.get(ep.program);
  const segs = ep.segments.map((s, si) => {
    const lines = s.lines.map((l) => {
      const sp = speaker(l.who, app);
      // What someone on the desk does, not says ("Micah Richards is in fits of laughter").
      if (l.act) return `<p class="ln act"><i>${esc(l.text)}</i></p>`;
      if (sp.system) return `<p class="ln sys">${esc(l.text)}${l.pending ? ` <button type="button" class="btn sm" data-act="goto-iv" data-iv="${esc(l.pending)}">Answer now</button>` : ''}</p>`;
      return `<p class="ln${sp.you ? ' you' : ''}">${l.at != null ? `<span class="min">${esc(l.at)}'</span>` : ''}<b>${esc(sp.name)}${sp.fictional ? ' <i>(fictional)</i>' : ''}</b> ${esc(l.text)}${l.fact ? ` ${chips([FACT])}<span class="factnote">record figures only; the age is from your career</span>` : ''}</p>`;
    }).join('');
    const hl = (s.graphics || []).map((g) => `<figure class="hl">${goalDiagram(g)}<figcaption>${g.minute != null ? `${esc(g.minute)}' · ` : ''}${esc((g.goalType || 'goal').replace('-', ' '))}${g.assist ? ` · assist ${esc(g.assist)}` : ''}<br><span>${esc(g.note)}</span></figcaption></figure>`).join('');
    const claims = s.claims?.length ? `<ul class="claims">${s.claims.map((c) => `<li><b>${esc(person(c.by)?.name || '')}</b>${c.made ? ` on ${esc(shortDate(c.made))}` : ''}: ${esc(c.said)} <span class="out o-${esc(c.outcome)}">${esc({ right: 'proved right', wrong: 'proved wrong', open: 'still open', void: 'did not count' }[c.outcome] || c.outcome)}</span></li>`).join('')}</ul>` : '';
    return `<section class="seg" id="seg-${si}"><h4>${esc(s.title)}</h4>${graphicHtml(s.graphic, app)}${hl ? `<div class="hls">${hl}</div>` : ''}${claims}${lines}</section>`;
  }).join('');
  return `<article class="episode">
  <header class="ep-head">
    <div class="ep-prog">${esc(ep.programName)}</div>
    <h2>${esc(ep.title)}</h2>
    <p class="ep-meta">${esc(fmtDay(ep.date || b?.date))}${castNames.length ? ` · ${esc(castNames.join(', '))}` : ''}</p>
    <div>${chips(ep.labels)}</div>
    <p class="note">${esc(ep.note)}${ep.translated ? ` ${esc(ep.translated)}` : ''}${ep.fictionalNote ? ` ${esc(ep.fictionalNote)}` : ''}</p>
  </header>
  ${segs}
  ${prog ? `<details class="basis"><summary>About the real programme ${chips([FACT])}</summary><p>${esc(prog.format || '')}</p>${prog.platforms ? `<p>Where it airs: ${esc(prog.platforms.join(', '))}.</p>` : ''}${sourceLinks(prog.sources, source)}</details>` : ''}
</article>`;
}

export function emptyState(title, text, action = '') {
  return `<div class="empty"><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}
