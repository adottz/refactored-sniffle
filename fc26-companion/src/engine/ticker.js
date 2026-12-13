// The career wire: a news ticker for Home, the way a sports channel runs one along the bottom of
// the screen. Every item comes from the career: the last result as logged, the simulated
// headlines and stories around it, what is trending, the simulated market value, a new chant in
// the stands, a club notice, a badge, and the next game on the calendar. Headlines labelled as
// rumour stay off it, and the wire itself is labelled as simulated wherever it shows.
import { mediaName, clubAt } from './career.js';
import { fixtureText } from './phrases.js';
import { RUMOR } from './labels.js';
import { nextFixture } from './calendar.js';
import { REG, findClubByName } from './registry.js';
import { fmtCount } from './util.js';
import { money, moneyDelta } from './value.js';

export const WIRE_LABEL = 'Career wire';
export const WIRE_NOTE = 'Made from your logged games and their simulated coverage. Not real football news.';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  return `${DAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
};
const COMP = { ucl: 'Champions League', uel: 'Europa League', uecl: 'Conference League', 'intl-friendly': 'International friendly', 'intl-comp': 'International', 'intl-tournament': 'International tournament', 'world-cup': 'World Cup', friendly: 'Friendly' };
const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

// What the player did in a game, in a few words: "2 goals, 1 assist, rated 8.4".
function line(m) {
  if (!m.played) return 'unused';
  const g = m.goals.length;
  const a = m.assists.length;
  return [g ? plural(g, 'goal') : '', a ? plural(a, 'assist') : '', m.rating != null ? `rated ${m.rating.toFixed(1)}` : '', m.motm ? 'Player of the Match' : '', m.red ? 'sent off' : ''].filter(Boolean).join(', ') || `${m.minutes || 0} minutes`;
}

// The wire, in the order it runs: the latest result first, the next game last.
export function wireItems(state, world, { value = null, chants = [], cabinet = null, limit = 12 } = {}) {
  const items = [];
  const seen = new Set();
  const add = (tag, text, open = null) => {
    const t = String(text || '').trim();
    const k = t.toLowerCase();
    if (!t || seen.has(k)) return;
    seen.add(k);
    items.push({ id: `w${items.length}`, tag, text: t, open });
  };
  const bundles = world.bundles;
  const last = bundles[bundles.length - 1];
  const recent = bundles.slice(-2).reverse();
  const name = mediaName(state);

  // The latest game played, as a scoreboard shows it, and what the player did in it.
  const lastGame = [...bundles].reverse().find((b) => b.kind === 'match' && b.match.played);
  if (lastGame) {
    const m = lastGame.match;
    add('Full time', `${fixtureText(m, lastGame.club.short)}: ${name} ${line(m)}`, { act: 'open-bundle', id: lastGame.id });
  }

  // Simulated headlines from the last two entries, newest first, in English where the paper
  // gave one; never one labelled as rumour.
  let heads = 0;
  for (const b of recent) {
    for (const a of b.articles || []) {
      if (heads >= 3) break;
      // Rumours stay off; so do the player-ratings pieces, whose headline is only the fixture.
      if ((a.labels || []).includes(RUMOR) || a.kind === 'ratings') continue;
      const h = a.headlineEn || a.headline;
      if (!h) continue;
      const before = items.length;
      add('Headline', h, { act: 'open-bundle', id: b.id });
      if (items.length > before) heads += 1;
    }
  }

  // What is trending after the latest entry.
  for (const t of last?.trending || []) add('Trending', `${t.tag}, ${fmtCount(t.posts)} posts`, { act: 'tab', tab: 'feed', bundle: last.id });

  // The simulated market value after the latest entry.
  if (value?.points?.length) {
    const p = value.points[value.points.length - 1];
    add('Value', `Simulated market value ${money(p.value)}${Math.abs(p.delta) >= 0.025 ? ` (${moneyDelta(p.delta)})` : ''}`, { act: 'tab', tab: 'stats' });
  }

  // A chant born in the last three entries.
  const fresh = new Set(bundles.slice(-3).map((b) => b.id));
  const chant = [...chants].reverse().find((c) => fresh.has(c.bundleId));
  if (chant) add('Chant', `New in the stands${chant.team === 'nation' ? ' for the national team' : ` at ${chant.teamShort}`}: “${chant.lines[0].replace(/[,;]$/, '')}”`, { act: 'open-bundle', id: chant.bundleId });

  // The stories running after the latest entry, the biggest first.
  for (const st of [...(last?.stories || [])].sort((a, b) => b.intensity - a.intensity).slice(0, 2)) {
    if (st.intensity >= 0.6) add('Story', st.title, { act: 'open-bundle', id: last.id });
  }

  // What the club or the authorities did.
  for (const n of last?.notices || []) add('Club', n.title, { act: 'open-bundle', id: last.id });

  // A badge earned with the latest entry.
  for (const id of (last && cabinet?.byBundle?.[last.id]) || []) {
    const bd = cabinet.badges.find((x) => x.id === id);
    if (bd) add('Badge', `Badge unlocked: ${bd.name}`, { act: 'tab', tab: 'cabinet' });
  }

  // The next game on the calendar, always last, however long the wire.
  const out = items.slice(0, Math.max(1, limit - 1));
  const nf = nextFixture(state);
  if (nf) {
    const cup = REG.leagues.get(clubAt(state, nf.date)?.league)?.cup;
    const comp = nf.comp === 'league' ? '' : nf.comp === 'cup' ? cup || 'Cup' : COMP[nf.comp] || '';
    const opp = findClubByName(nf.opponent)?.short || nf.opponent;
    out.push({ id: `w${items.length}`, tag: 'Next', text: `${opp} (${nf.home ? 'H' : 'A'}), ${day(nf.date)}${nf.kickoff ? ` ${nf.kickoff}` : ''}${comp ? ` · ${comp}` : ''}`, open: { act: 'preview' } });
  }
  return out;
}
