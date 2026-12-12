// The trophy cabinet: a shelf of what the career has won (finals won and titles logged as news,
// with individual awards as medals), the counts, the silverware season by season, the badges
// closest to being earned, and the badge wall, the secret ones hidden until they are found.
// Worked out by engine/cabinet.js from the games and news logged: a career simulation, not
// real-world news. Also the pieces other screens show: the Home teaser, and on Matchday the
// winners' banner and the badges a game earned.
import { BADGE_GROUPS, badgesOf } from '../../engine/cabinet.js';
import { trophyArt } from '../pictures.js';
import { esc, fmtDate, shortDate, plural } from '../util.js';
import { emptyState } from './common.js';

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

// Which drawing stands for a trophy: its competition when it is a final, its name when it was
// logged as news. An award is a medal.
export function trophyShape(t) {
  if (t.kind === 'award') return 'medal';
  if (t.from === 'final') {
    if (['intl-tournament', 'world-cup'].includes(t.comp)) return 'star';
    return ['ucl', 'uel', 'uecl'].includes(t.comp) ? 'big' : 'cup';
  }
  const n = String(t.name || '').toLowerCase();
  if (/champions league|europa|conference/.test(n)) return 'big';
  if (/super ?cup|supercopa|supercoppa|shield|troph[ée]e des champions/.test(n)) return 'shield';
  if (/world cup|\beuros?\b|copa am[ée]rica|nations league|africa cup|asian cup|gold cup|olympic/.test(n)) return 'star';
  if (/\btitle\b|league|liga\b|serie a|bundesliga|ligue 1|premiership|championship|eredivisie|scudetto/.test(n)) return 'plate';
  return 'cup';
}

// The shelf: trophies and awards together, oldest first.
const shelfItems = (cab) => [...cab.trophies.map((t) => ({ ...t, kind: 'trophy' })), ...cab.honours.map((h) => ({ ...h, kind: 'award' }))].sort(byDate);

const COUNT_WORD = {
  goals: ['goal', 'goals'], assists: ['assist', 'assists'], apps: ['game', 'games'], motm: ['Player of the Match award', 'Player of the Match awards'],
  pens: ['penalty', 'penalties'], headers: ['header', 'headers'], cs: ['clean sheet', 'clean sheets'],
};
const toGo = (x) => {
  const left = x.progress.of - x.progress.n;
  const [one, many] = COUNT_WORD[x.count] || ['more', 'more'];
  return `${left} more ${left === 1 ? one : many}`;
};

// The next badge of each kind that is counted (goals, games...), closest first.
export function nearlyThere(cab, n = 3) {
  const seen = new Set();
  const next = [];
  for (const x of cab.badges) {
    if (!x.count || x.earned || seen.has(x.count)) continue;
    seen.add(x.count);
    if (x.progress?.n > 0) next.push(x);
  }
  return next.sort((a, b) => b.progress.n / b.progress.of - a.progress.n / a.progress.of).slice(0, n);
}

// The badges earned most recently, newest first.
export const latestBadges = (cab, n = 3) => cab.badges.filter((x) => x.earned).sort((a, b) => -byDate(a.earned, b.earned)).slice(0, n);

const SEASON_WORD = { 2: 'The double', 3: 'The treble', 4: 'The quadruple', 5: 'The quintuple' };
const pct = (x) => Math.max(0, Math.min(100, (x.progress.n / x.progress.of) * 100)).toFixed(0);
const openWord = (b) => (b?.kind === 'match' ? 'Open that matchday' : 'Open that day');

function shelf(cab, app) {
  const items = shelfItems(cab);
  const slot = (t) => {
    const b = app.world.bundles.find((x) => x.id === t.bundleId);
    const said = `${t.name}, ${t.season}${t.team ? `, ${t.team}` : ''}. ${b?.kind === 'match' ? 'Open the final' : 'Open that day'}.`;
    return `<li class="slot${t.kind === 'award' ? ' medal' : ''}"><button class="slot-b" data-act="open-bundle" data-id="${esc(t.bundleId)}" aria-label="${esc(said)}">
      <span class="slot-art">${trophyArt(trophyShape(t), 64)}</span><span class="slot-cap"><b>${esc(t.name)}</b><span>${esc(t.season)}</span></span></button></li>`;
  };
  const ghost = `<li class="slot ghost" aria-hidden="true"><span class="slot-b"><span class="slot-art">${trophyArt('ghost', 64)}</span><span class="slot-cap"><b>${items.length ? 'The next one' : 'Your first trophy'}</b><span>Space kept</span></span></span></li>`;
  const note = items.length ? '' : '<li class="slot-note"><p>Win a final and log it, or log a title you won as news, and it stands here.</p></li>';
  return `<div class="cabinet"><ol class="shelf" aria-label="${items.length ? `${plural(cab.trophies.length, 'trophy', 'trophies')} and ${plural(cab.honours.length, 'award')}, oldest first` : 'The shelf is empty so far'}">${items.map(slot).join('')}${ghost}${note}</ol></div>`;
}

function tile(label, value, sub = '') {
  return `<div class="tile-n"><span>${esc(label)}</span><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
}

function silverware(cab, app) {
  if (!cab.trophies.length && !cab.honours.length) {
    return `<p class="muted">No silverware yet. A final you win and log goes in by itself. A league title, or anything else you win without logging the final, goes in when you log it as news: Trophy won.</p>
    <button class="btn ghost sm" data-act="tab" data-tab="log" data-mode="event" data-etype="trophy">Log a trophy</button>`;
  }
  const row = (t, shape) => {
    const b = app.world.bundles.find((x) => x.id === t.bundleId);
    return `<li><span class="sv-art" aria-hidden="true">${trophyArt(shape, 34)}</span><div><b>${esc(t.name)}</b><small>${esc([t.team, fmtDate(t.date)].filter(Boolean).join(' · '))}</small>${t.detail ? `<p>${esc(t.detail)}</p>` : ''}<button class="linkish" data-act="open-bundle" data-id="${esc(t.bundleId)}">${openWord(b)}</button></div></li>`;
  };
  // Season by season, newest first; a season's trophies in the order they were won.
  const groups = new Map();
  for (const t of cab.trophies) {
    if (!groups.has(t.group)) groups.set(t.group, []);
    groups.get(t.group).push(t);
  }
  const seasons = [...groups.entries()].reverse().map(([season, ts]) => {
    const word = ts.length >= 2 ? SEASON_WORD[Math.min(ts.length, 5)] : '';
    return `<li class="sv-season"><h3>${esc(season)}${word ? ` <span class="tag-gold">${esc(word)}</span>` : ''}</h3><ul class="sv">${ts.map((t) => row(t, trophyShape(t))).join('')}</ul></li>`;
  }).join('');
  const awards = cab.honours.slice().reverse().map((h) => row(h, 'medal')).join('');
  return `${seasons ? `<ol class="sv-seasons">${seasons}</ol>` : '<p class="muted">No trophies yet: win a final, or log a title you won as news.</p>'}
    ${awards ? `<h3>Individual awards</h3><ul class="sv">${awards}</ul>` : ''}`;
}

function nearPanel(cab) {
  const near = nearlyThere(cab);
  const latest = latestBadges(cab);
  const nearHtml = near.length ? `<ul class="near">${near.map((x) => `<li><span class="bd-i sm" aria-hidden="true">${x.icon}</span><div><b>${esc(toGo(x))}</b><span>for ${esc(x.name)}</span><div class="meter" role="img" aria-label="${x.progress.n} of ${x.progress.of}"><i style="width:${pct(x)}%"></i></div></div></li>`).join('')}</ul>`
    : `<p class="muted">${cab.earned ? 'Nothing counted is close right now. Keep playing.' : 'Your first badges come with your first game: a debut, a first start, a first goal.'}</p>`;
  const latestHtml = latest.length ? `<h3>Latest</h3><ul class="bd-chips">${latest.map((x) => `<li><button class="bd-chip" data-act="badge-open" data-id="${esc(x.id)}"><span aria-hidden="true">${x.icon}</span>${esc(x.name)}<small>${esc(shortDate(x.earned.date))}</small></button></li>`).join('')}</ul>` : '';
  return `${nearHtml}${latestHtml}`;
}

function badgeTile(x, ui) {
  const hidden = x.secret && !x.earned;
  const sel = ui.badge === x.id;
  const fresh = !!ui.newBadges?.has(x.id);
  const sub = x.earned ? shortDate(x.earned.date) : x.progress ? `${x.progress.n} of ${x.progress.of}` : hidden ? '???' : 'Not yet';
  return `<li class="bd${x.earned ? ' on' : ''}${hidden ? ' hid' : ''}${sel ? ' sel' : ''}${fresh ? ' new' : ''}" id="bd-${esc(x.id)}">
    <button class="bd-b" data-act="badge" data-id="${esc(x.id)}" aria-expanded="${sel}"${sel ? ' aria-controls="bd-detail"' : ''}>
      <span class="bd-i" aria-hidden="true">${hidden ? '?' : x.icon}</span><b>${esc(hidden ? 'Secret badge' : x.name)}</b><small>${esc(sub)}<span class="vh">, ${x.earned ? 'earned' : 'not earned yet'}</span></small>
      ${x.progress ? `<span class="bd-m" aria-hidden="true"><i style="width:${pct(x)}%"></i></span>` : ''}${fresh ? '<em class="bd-new">New</em>' : ''}
    </button></li>`;
}

function badgeDetail(x, app) {
  const hidden = x.secret && !x.earned;
  const name = hidden ? 'Secret badge' : x.name;
  const b = x.earned ? app.world.bundles.find((y) => y.id === x.earned.bundleId) : null;
  const body = hidden ? `<p class="bd-hint">${esc(x.hint || 'Keep playing.')}</p><p class="muted small">A secret badge: it shows what it is once you find it. Some careers never do, and it is not always something to be proud of.</p>`
    : `<p>${esc(x.how)}</p>${x.earned ? `<p class="muted small">Earned ${esc(fmtDate(x.earned.date))}${x.earned.detail ? `, ${esc(x.earned.detail)}` : ''}.</p>`
      : x.progress ? `<div class="meter" role="img" aria-label="${x.progress.n} of ${x.progress.of}"><i style="width:${pct(x)}%"></i></div><p class="muted small">${x.progress.n} of ${x.progress.of} so far: ${esc(toGo(x))}.</p>` : ''}`;
  return `<li class="bd-detail" id="bd-detail" role="region" aria-label="${esc(name)}">
    <span class="bd-i big" aria-hidden="true">${hidden ? '?' : x.icon}</span>
    <div class="bd-txt"><h4>${esc(name)}${x.secret && x.earned ? ' <span class="tag-gold">Secret</span>' : ''}</h4>${body}${b ? `<button class="btn sm" data-act="open-bundle" data-id="${esc(b.id)}">${openWord(b)}</button>` : ''}</div>
    <button class="bd-x" data-act="badge" data-id="${esc(x.id)}" aria-label="Close">×</button>
  </li>`;
}

// The wall: one row a group, its badges as a strip of icons (bright when earned), that opens to
// the badges themselves. A group with the badge being looked at is open.
function badgeWall(cab, app) {
  const groups = BADGE_GROUPS.map(([g, label]) => {
    const list = cab.badges.filter((x) => x.group === g);
    if (!list.length) return '';
    const got = list.filter((x) => x.earned).length;
    const open = app.ui.open.has(`bg-${g}`) || list.some((x) => x.id === app.ui.badge);
    const items = [];
    for (const x of list) {
      items.push(badgeTile(x, app.ui));
      if (app.ui.badge === x.id) items.push(badgeDetail(x, app));
    }
    const strip = list.map((x) => `<i class="${x.earned ? 'on' : x.secret ? 'hid' : ''}">${x.secret && !x.earned ? '?' : x.icon}</i>`).join('');
    const fresh = list.filter((x) => app.ui.newBadges?.has(x.id)).length;
    return `<details class="bd-group" data-id="bg-${g}"${open ? ' open' : ''}>
      <summary><span class="bg-t"><b>${esc(label)}</b><span>${got} of ${list.length}${g === 'secret' ? ' found' : ''}${fresh ? ` · <em class="bd-new in">${fresh} new</em>` : ''}</span></span><span class="bg-strip" aria-hidden="true">${strip}</span></summary>
      <ul class="bd-grid">${items.join('')}</ul>
    </details>`;
  }).join('');
  const all = (cab.earned / cab.total) * 100;
  return `<section class="panel badges" aria-labelledby="bd-h">
    <h2 id="bd-h">Badges <span class="muted">${cab.earned} of ${cab.total}</span></h2>
    <div class="meter" role="img" aria-label="${cab.earned} of ${cab.total} badges"><i style="width:${all.toFixed(1)}%"></i></div>
    <p class="muted small">Open a group, then tap a badge for how it is earned or the game that earned it. Secret badges stay hidden until you find them.</p>
    ${groups}
  </section>`;
}

export function cabinetView(app) {
  const cab = app.cabinet?.();
  if (!cab) return `<section class="band narrow"><h1 class="page">Trophy cabinet</h1>${emptyState('The cabinet could not be opened', 'Your career is safe. Try again after your next entry.')}</section>`;
  const finals = cab.trophies.filter((t) => t.from === 'final').length;
  const tiles = [
    tile('Trophies', cab.trophies.length, finals ? `${plural(finals, 'final')} won` : ''),
    tile('Individual awards', cab.honours.length),
    tile('Player of the Match', cab.motm),
    tile('Badges', `${cab.earned}/${cab.total}`, cab.secretsFound ? `${cab.secretsFound} of ${cab.secrets} secret ones found` : 'Some are secret'),
  ].join('');
  return `<section class="band cab">
  <h1 class="page">Trophy cabinet</h1>
  ${shelf(cab, app)}
  <div class="kpis k4">${tiles}</div>
  <div class="two">
    <div class="panel"><h2>Silverware</h2>${silverware(cab, app)}</div>
    <div class="panel"><h2>Nearly there</h2>${nearPanel(cab)}</div>
  </div>
  ${badgeWall(cab, app)}
  <p class="muted small">Worked out from the games and news you logged: a career simulation, not real-world news. A final you win and log is a trophy by itself; a league title or anything else you win goes in when you log it as news.</p>
</section>`;
}

// Home: the cabinet in a few lines, with its newest trophies on a small shelf.
export function cabinetTeaser(app) {
  const cab = app.cabinet?.();
  if (!cab) return '';
  const items = shelfItems(cab).slice(-5);
  const latest = latestBadges(cab, 1)[0];
  const near = nearlyThere(cab, 1)[0];
  return `<div class="panel cab-tease"><h2>Trophy cabinet</h2>
    ${items.length ? `<div class="mini-shelf" aria-hidden="true">${items.map((t) => trophyArt(trophyShape(t), 40)).join('')}</div>` : ''}
    <p><b>${plural(cab.trophies.length, 'trophy', 'trophies')}</b> · <b>${cab.earned} of ${cab.total} badges</b>${cab.secretsFound ? ` · ${cab.secretsFound} secret` : ''}</p>
    ${latest ? `<p class="small"><span class="muted">Latest badge:</span> <span aria-hidden="true">${latest.icon}</span> ${esc(latest.name)}, ${esc(shortDate(latest.earned.date))}</p>` : ''}
    ${near ? `<p class="small"><span class="muted">Nearly there:</span> ${esc(toGo(near))} for ${esc(near.name)}</p>` : ''}
    <button class="btn ghost sm" data-act="tab" data-tab="cabinet">Open the cabinet</button></div>`;
}

// Matchday: the banner for a trophy won that day.
export function wonBanner(b, app) {
  const t = app.cabinet?.()?.trophies.find((x) => x.bundleId === b.id);
  if (!t) return '';
  return `<div class="won"><span class="won-art" aria-hidden="true">${trophyArt(trophyShape(t), 52)}</span><div><span class="kicker">Silverware</span><b>${esc(t.name)}</b><span>${esc([t.team, t.season].filter(Boolean).join(' · '))}. It is in your trophy cabinet.</span></div><button class="btn kit sm" data-act="tab" data-tab="cabinet">See it</button></div>`;
}

// Matchday: the badges this game or this news earned.
export function badgeRow(b, app) {
  const cab = app.cabinet?.();
  const list = cab ? badgesOf(cab, b.id) : [];
  if (!list.length) return '';
  const fresh = app.ui.newBadges;
  return `<div class="earned-row"><span class="kicker">Badges earned</span><ul class="bd-chips">${list.map((x) => `<li><button class="bd-chip${fresh?.has(x.id) ? ' new' : ''}" data-act="badge-open" data-id="${esc(x.id)}"><span aria-hidden="true">${x.icon}</span>${esc(x.name)}${x.secret ? '<small>Secret</small>' : ''}${fresh?.has(x.id) ? '<em class="bd-new">New</em>' : ''}</button></li>`).join('')}</ul></div>`;
}
