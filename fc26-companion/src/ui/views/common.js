// Cards shared by several screens: posts, articles, interviews, episode transcripts, the
// scoreboard. Every card shows its labels, so a screenshot of one card still says what it is.
import { REG, person, source, outlet } from '../../engine/registry.js';
import { toneLabel } from '../../engine/interviews.js';
import { homeAway } from '../../engine/phrases.js';
import { result, compInfo } from '../../engine/career.js';
import { ACCOUNT_PLAYER, FACT } from '../../engine/labels.js';
import { esc, compact, chips, accountChip, fmtDay, shortDate, PLATFORM_NAMES, sourceLinks } from '../util.js';
import { goalDiagram, mediaTile } from '../pictures.js';

const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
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
    const t = { transfer: `Transfer to ${e.to?.short || ''}`, bid: `${e.club?.short || 'Club'}: ${BID_TITLE[e.status] || e.status}`, callup: e.team === 'u21' ? 'Under-21 call-up' : 'National team call-up', award: e.name || 'Award', injury: 'Injury', return: 'Back from injury', contract: 'New contract', sponsor: `Sponsor${e.brand ? `: ${e.brand}` : ''}`, captain: 'Named captain' };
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

export function postCard(p, app) {
  const a = p.account || {};
  const you = p.accountLabel === ACCOUNT_PLAYER || a.player;
  const handle = a.handle ? `<span class="handle">${esc(a.handle)}</span>` : '';
  const verified = a.official && a.handle ? '<span class="ver" title="Verified handle in the registry">Verified handle</span>' : '';
  const plat = PLATFORM_NAMES[p.platform] || p.platform;
  const m = p.metrics || {};
  const metrics = [
    m.views ? `${compact(m.views)} views` : '',
    m.likes ? `${compact(m.likes)} ${p.platform === 'reddit' ? 'upvotes' : 'likes'}` : '',
    m.reposts ? `${compact(m.reposts)} reposts` : '',
    m.replies ? `${compact(m.replies)} replies` : '',
    m.comments ? `${compact(m.comments)} comments` : '',
  ].filter(Boolean).join(' · ');
  const media = p.media ? `<figure class="tile">${mediaTile(p.media.kind, p.id)}<figcaption>${esc(p.media.caption || p.media.kind)}</figcaption></figure>` : '';
  const comments = (p.comments || []).slice(0, 3).map((c) => `<li><b>${esc(c.user)}</b> ${esc(c.text)}${c.likes ? `<span>${compact(c.likes)}</span>` : ''}</li>`).join('');
  const viral = p.viral ? '<span class="viral">Going viral</span>' : '';
  return `<article class="post p-${esc(p.platform)}${you ? ' mine' : ''}" id="post-${esc(p.id)}">
  <header><span class="plat">${esc(plat)}</span><b class="acct-name">${esc(a.name || '')}</b>${handle}${verified}${accountChip(p.accountLabel)}</header>
  ${p.flair ? `<div class="flair">${esc(p.flair)}</div>` : ''}
  ${p.title ? `<h4>${esc(p.title)}</h4>` : ''}
  ${p.text ? `<p lang="${esc(p.lang || 'en')}">${esc(p.text)}</p>` : ''}
  ${p.translation ? `<p class="tr">Translation: ${esc(p.translation)}</p>` : ''}
  ${media}
  <footer>${chips(p.labels)}${viral}<span class="met">${esc(metrics)}</span>${p.clock ? `<span class="met">${esc(p.clock)}</span>` : ''}</footer>
  ${comments ? `<ul class="cmts">${comments}</ul>` : ''}
  ${p.communityNote ? `<p class="note">${esc(p.communityNote)}</p>` : ''}
  ${you && p.followerGain != null ? `<p class="note">Your post: ${REACH[p.reach] || (p.viral ? REACH.viral : REACH.normal)}; +${compact(p.followerGain)} followers.</p>` : ''}
</article>`;
}

export function articleCard(a, app, { full = true } = {}) {
  const by = a.byline ? person(a.byline)?.name : a.bylineLabel;
  const out = outlet(a.outlet);
  const rating = a.rating ? `<div class="rating"><b>${esc(a.rating.display)}</b><span>${esc(a.rating.text)}${a.rating.textEn ? ` <i>(${esc(a.rating.textEn)})</i>` : ''}</span><small>${esc(a.rating.explain || '')}</small></div>` : '';
  const kindName = { report: 'Match report', analysis: 'Analysis', frontpage: 'Front page', ratings: 'Player ratings', national: 'National press', feature: 'Feature', column: 'Column', transfer: 'Transfer report', opponent: "Opponent's paper", event: 'News' }[a.kind] || 'Article';
  return `<article class="paper k-${esc(a.kind)}" id="art-${esc(a.id)}">
  <header><span class="outlet">${esc(a.outletName || out?.name || '')}</span><span class="kind">${esc(kindName)}</span>${chips(a.labels)}</header>
  <h3 lang="${esc(a.lang || 'en')}">${esc(a.headline)}</h3>
  ${a.headlineEn && a.headlineEn !== a.headline ? `<p class="tr">${esc(a.headlineEn)}</p>` : ''}
  ${by ? `<p class="byline">By ${esc(by)}${a.byline ? ' <span>(real journalist; this piece is simulated)</span>' : ''}</p>` : ''}
  ${rating}
  ${full ? (a.body || []).map((t) => `<p>${esc(t)}</p>`).join('') : ''}
  ${a.why ? `<p class="why">${esc(a.why)}</p>` : ''}
  <p class="note">${esc(a.note || '')}${a.lang && a.lang !== 'en' && a.body?.length ? ' Body text shown in English.' : ''}</p>
</article>`;
}

export function interviewCard(iv, app) {
  const who = iv.interviewer ? person(iv.interviewer)?.name : iv.interviewerLabel;
  // Before each question: the real reporter's name, or a short stand-in for unnamed ones.
  const asker = iv.interviewer ? who : iv.kind === 'mixed' || iv.kind === 'presser' ? 'Reporters' : 'Reporter';
  const answers = app.state.choices?.[iv.id]?.answers || {};
  const walked = iv.status === 'walked';
  const qs = iv.questions.filter((q) => !walked || q.gate).map((q) => {
    const picked = answers[q.id];
    const opts = q.options.map((o) => `<button type="button" class="opt t-${esc(o.tone)}${picked === o.id ? ' on' : ''}" data-act="answer" data-iv="${esc(iv.id)}" data-q="${esc(q.id)}" data-o="${esc(o.id)}" aria-pressed="${picked === o.id}">
      <span class="tone">${esc(toneLabel(o.tone))}</span><span>${esc(o.text)}</span></button>`).join('');
    return `<li class="q"><p class="qtext"><b>${esc(asker)}:</b> ${esc(q.text)}</p><div class="opts">${opts}</div></li>`;
  }).join('');
  const status = { pending: 'Waiting for your answers', partial: 'Partly answered', answered: 'Answered', walked: 'You walked through' }[iv.status] || iv.status;
  return `<article class="iv s-${esc(iv.status)}" id="iv-${esc(iv.id)}">
  <header><span class="outlet">${esc(capFirst(iv.outletName || 'Interview'))}</span><span class="kind">${esc(status)}</span>${chips(iv.labels)}</header>
  <h3>${esc(iv.title)}</h3>
  <p class="byline">${iv.interviewer ? `Asked by ${esc(who)} <span>(real journalist; these questions are simulated)</span>` : esc(who || 'Reporter not named')}</p>
  <ol class="qs">${qs}</ol>
  ${walked ? '<p class="why">You walked through, so no questions were asked. Tap “Stop and talk” to change that.</p>' : ''}
  ${iv.quotes?.length ? `<p class="why">Quoted afterwards: “${esc(iv.quotes[0])}”</p>` : ''}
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
