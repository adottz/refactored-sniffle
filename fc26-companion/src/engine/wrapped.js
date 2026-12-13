// Season Wrapped: one season of the career as a run of story cards, the way a music app sums up a
// year. Every number comes from the games and news logged and from what the companion made around
// them (coverage, fame, the phone, the trophy cabinet). It is a career simulation: nothing here is
// real-world news, and no real person is named.
import { totals } from './stats.js';
import { seasonOf, compInfo, roleGroup, GOAL_TYPES } from './career.js';
import { REG, findClubByName } from './registry.js';
import { rngFor } from './rng.js';
import { money, moneyDelta, valueSpan } from './value.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const dayMonth = (d) => `${Number(d.slice(8, 10))} ${MON[Number(d.slice(5, 7)) - 1]}`;
const fullDate = (d) => `${dayMonth(d)} ${d.slice(0, 4)}`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const word = (n, one, many = `${one}s`) => (n === 1 ? one : many);
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const grouped = (n) => Math.round(n).toLocaleString('en-GB');
// Follower counts as the rest of the app writes them: 950, 7.4k, 738k, 2.8M, 12M.
export function compact(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}
const signedCompact = (n) => (n > 0 ? `+${compact(n)}` : n < 0 ? `−${compact(-n)}` : '±0');
// A game's competition as the rest of the app names it.
const COMP_WORD = { 'intl-friendly': 'International friendly', 'intl-comp': 'Competitive international', 'intl-tournament': 'International tournament', 'world-cup': 'World Cup', friendly: 'Club friendly' };
function compName(b) {
  const m = b.match;
  const ci = compInfo(m);
  if (ci.short) return ci.short;
  const club = b.playerClub || b.club;
  const lg = club?.league && club.league !== 'other' ? REG.leagues.get(club.league) : null;
  if (m.comp === 'league') return lg?.name || 'League';
  if (m.comp === 'cup') return lg?.cup || 'Cup';
  return COMP_WORD[m.comp] || '';
}
const short = (name) => findClubByName(name)?.short || name;
const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

// The seasons with a game played in them, oldest first.
export function wrappedSeasons(world) {
  return [...new Set(world.bundles.filter((b) => b.kind === 'match' && b.match.played).map((b) => b.season))].sort();
}

// A season is over once a game of a later season is logged.
export const seasonDone = (world, season) => world.bundles.some((b) => b.kind === 'match' && b.season > season);

// The badges worth a line in a season's moments, rarest first. Trophies are kept for the last
// card, so the moments never give the ending away.
const MOMENT_ORDER = ['four', 'rating-10', 'hat-trick', 'late-winner', 'final-goal', 'ko-goal', 'bicycle', 'ucl-goal', 'intl-goal', 'first-goal', 'free-kick',
  'streak-5', 'rating-9', 'derby', 'birthday', 'top-side', 'solo', 'chip', 'volley', 'long-range', 'first-potm', 'ucl-debut', 'cap', 'final', 'debut', 'transfer', 'captain', 'award', 'viral',
  'stage-5', 'stage-4', 'stage-3', 'followers-10m', 'followers-1m', 'comeback', 'celebration', 'brace'];

// Lines picked by the season's seed, so a season always reads the same.
const LINES = {
  intro: ['Here is how it went.', 'Let\'s look back.', 'One season, in a few cards.'],
  opponent: ['They have seen enough of you.', 'Their defenders know your name by now.', 'They will be glad the season is over.'],
  trouble: ['The press office would like a word.', 'Your agent has started screening calls.', 'The club\'s media team needs a holiday.'],
  outroDone: ['See you next season.', 'Same again next year?', 'Rest up. Pre-season is coming.'],
  outroOn: ['To be continued.', 'The season is not over yet.', 'More to come.'],
};

export function wrappedFor(state, world, season, { cabinet = null, phone = null, value = null, chants = null } = {}) {
  const rng = rngFor(state.seed, 'wrapped', season);
  const pick = (k) => rng.pick(LINES[k]);
  const inSeason = world.bundles.filter((b) => (b.kind === 'match' ? b.season : seasonOf(b.date)) === season);
  const games = inSeason.filter((b) => b.kind === 'match' && b.match.played);
  if (!games.length) return null;
  const done = seasonDone(world, season);
  const pos = state.player.position;
  const role = roleGroup(pos);
  const t = totals(games.map((b) => b.match), pos);
  const cards = [];
  const add = (c) => cards.push({ id: `${season}:${c.kind}`, ...c });

  // Who the season was played for.
  const clubs = [...new Set(games.filter((b) => !compInfo(b.match).isIntl).map((b) => (b.playerClub || b.club)?.name).filter(Boolean))];
  const nation = games.find((b) => compInfo(b.match).isIntl)?.club?.name || '';
  add({
    kind: 'intro', tone: 'pitch', kicker: done ? 'Season wrapped' : 'Season wrapped, so far', big: season, line: state.player.name,
    sub: [clubs.join(', then '), nation].filter(Boolean).join(' · '), note: pick('intro'),
  });

  // Games and minutes.
  const hours = Math.round(t.minutes / 60);
  const { W, D, L } = t.results;
  const starts = t.apps === 1 ? (t.starts ? 'A start' : 'From the bench')
    : t.starts === t.apps ? `Started all ${t.apps}` : !t.starts ? `All ${t.apps} from the bench` : `${plural(t.starts, 'start')}, ${t.apps - t.starts} from the bench`;
  add({
    kind: 'games', tone: 'kit', kicker: 'On the pitch', big: String(t.apps), unit: word(t.apps, 'game'),
    line: hours >= 1 ? `${grouped(t.minutes)} minutes. That is ${plural(hours, 'hour')} of football.` : `${plural(t.minutes, 'minute')} on the pitch.`,
    sub: `${starts}. With you on the pitch: won ${W}, drew ${D}, lost ${L}.`,
  });

  // Goals, and how they went in.
  if (t.goals) {
    const kinds = GOAL_TYPES.map((g) => ({ label: g.label, n: games.reduce((n, b) => n + b.match.goals.filter((x) => (x.type || 'other') === g.id).length, 0) })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    const fav = kinds[0];
    add({
      kind: 'goals', tone: 'fire', kicker: 'Goals', big: String(t.goals), unit: word(t.goals, 'goal'),
      line: t.goals > 1 ? `One every ${t.minsPerGoal} minutes.` : `In ${plural(t.apps, 'game')}.`,
      bars: kinds.slice(0, 5),
      sub: kinds.length > 1 && fav.n > kinds[1].n ? `Favourite finish: ${fav.label.toLowerCase()}.` : '',
    });
  }
  // Clean sheets, for keepers and defenders.
  if ((role === 'gk' || role === 'def') && t.cleanSheets) {
    add({
      kind: 'clean', tone: 'pitch', kicker: 'Clean sheets', big: String(t.cleanSheets), unit: word(t.cleanSheets, 'clean sheet'),
      line: `In ${plural(t.apps, 'game')}.`, sub: role === 'gk' && t.saves ? `${plural(t.saves, 'save')} along the way.` : '',
    });
  }
  // Assists.
  if (t.assists >= 2) {
    add({
      kind: 'assists', tone: 'pitch', kicker: 'Assists', big: String(t.assists), unit: 'assists',
      line: `${t.goals + t.assists} goals you scored or set up.`, sub: `One every ${Math.round(t.minutes / t.assists)} minutes.`,
    });
  }

  // The best game: the highest rating, then the most goals and assists.
  const ga = (b) => b.match.goals.length + b.match.assists.length;
  const best = games.reduce((p, b) => {
    const r = b.match.rating ?? -1;
    const pr = p.match.rating ?? -1;
    return r > pr || (r === pr && ga(b) > ga(p)) ? b : p;
  });
  if (best.match.rating != null || ga(best)) {
    const m = best.match;
    const what = [m.goals.length ? plural(m.goals.length, 'goal') : '', m.assists.length ? plural(m.assists.length, 'assist') : '', m.rating != null ? `rated ${m.rating.toFixed(1)}` : ''].filter(Boolean).join(', ');
    add({
      kind: 'best', tone: 'night', kicker: 'Your best game', big: `v ${short(m.opponent)}`,
      line: `${m.score[0]}-${m.score[1]}${m.pens ? ` (${m.pens[0]}-${m.pens[1]} on penalties)` : ''}: ${what}.`,
      sub: [compName(best), fullDate(best.date), m.motm ? 'Player of the Match' : ''].filter(Boolean).join(' · '), bundleId: best.id,
    });
  }

  // The opponent scored against most.
  const vs = new Map();
  for (const b of games) {
    const k = short(b.match.opponent);
    const x = vs.get(k) || { name: k, goals: 0, games: 0 };
    x.goals += b.match.goals.length;
    x.games += 1;
    vs.set(k, x);
  }
  const fav = [...vs.values()].filter((x) => x.goals >= 2).sort((a, b) => b.goals - a.goals || a.games - b.games)[0];
  if (fav) add({ kind: 'opponent', tone: 'fire', kicker: 'Favourite opponent', big: fav.name, line: `${plural(fav.goals, 'goal')} in ${plural(fav.games, 'game')}.`, sub: pick('opponent') });

  // Moments: the season's rarest badges.
  const badges = cabinet ? cabinet.badges.filter((x) => x.earned && seasonOf(x.earned.date) === season) : [];
  const moments = MOMENT_ORDER.map((id) => badges.find((x) => x.id === id)).filter(Boolean).slice(0, 5);
  if (moments.length >= 2) {
    add({ kind: 'moments', tone: 'night', kicker: 'Moments', big: null, line: 'The ones to remember.', list: moments.map((x) => ({ icon: x.icon, text: x.name, sub: [x.earned.detail, dayMonth(x.earned.date)].filter(Boolean).join(', ') })) });
  }

  // A chant the fans made up this season: the club's first, else the national team's.
  const sung = (chants || []).filter((x) => seasonOf(x.date) === season).sort((a, b) => (a.team === b.team ? 0 : a.team === 'club' ? -1 : 1));
  if (sung.length) {
    const ch = sung[0];
    const also = sung.slice(1).map((x) => (x.team === 'nation' ? 'one for your country' : `one at ${x.teamShort}`));
    add({
      kind: 'chant', tone: 'terrace', kicker: 'From the stands', big: null,
      line: ch.team === 'nation' ? 'Your country\'s fans made you a song.' : `The ${ch.teamShort} fans made you a song.`,
      quote: { text: ch.lines.join(' / '), lines: ch.lines, label: 'Simulated chant' },
      sub: `First sung on ${dayMonth(ch.date)}. ${ch.why}.${also.length ? ` And ${list(also)}.` : ''}`, bundleId: ch.bundleId,
    });
  }

  // Ratings.
  if (t.ratedGames >= 3) {
    const eights = games.filter((b) => (b.match.rating ?? 0) >= 8).length;
    add({
      kind: 'rating', tone: 'night', kicker: 'Match ratings', big: t.rating.toFixed(2), unit: 'average',
      line: t.motm ? `Player of the Match ${times(t.motm)}.` : 'No Player of the Match award yet.',
      sub: eights ? `Rated 8 or better in ${plural(eights, 'game')}.` : '',
    });
  }

  // Fame and followers, from the season's first entry to its last.
  const first = inSeason[0];
  const last = inSeason[inSeason.length - 1];
  const f0 = first.fameBefore;
  const f1 = last.fameAfter;
  if (f0 && f1) {
    const plats = [['instagram', 'Instagram'], ['x', 'X'], ['tiktok', 'TikTok']];
    const gain = plats.reduce((n, [k]) => n + ((f1.followers?.[k] || 0) - (f0.followers?.[k] || 0)), 0);
    add({
      kind: 'fame', tone: 'kit', kicker: 'Fame', big: signedCompact(gain), unit: 'followers',
      line: f0.stage?.id !== f1.stage?.id ? `From ${f0.stage.name} to ${f1.stage.name}.` : `${f1.stage.name}, all season.`,
      list: plats.map(([k, label]) => ({ text: label, sub: `${signedCompact((f1.followers?.[k] || 0) - (f0.followers?.[k] || 0))} · ${compact(f1.followers?.[k] || 0)} now` })),
    });
  }

  // The simulated market value, from before the season's first entry to after its last.
  const span = value ? valueSpan(value, (x) => seasonOf(x.date) === season) : null;
  if (span && span.points.length >= 2) {
    const { from, to, peak, up, down, change } = span;
    add({
      kind: 'value', tone: 'steel', kicker: 'Simulated market value', big: money(to),
      line: Math.abs(change) < 0.025 ? `The same as at the start: ${money(from)}.` : `${change > 0 ? 'Up' : 'Down'} from ${money(from)} at the start of the season.`,
      list: [
        peak.value > to ? { icon: '📈', text: `Peak ${money(peak.value)}`, sub: `${peak.why} · ${dayMonth(peak.date)}` } : null,
        up ? { icon: '⬆️', text: `Biggest rise ${moneyDelta(up.delta)}`, sub: `${up.why} · ${dayMonth(up.date)}` } : null,
        down ? { icon: '⬇️', text: `Biggest fall ${moneyDelta(down.delta)}`, sub: `${down.why} · ${dayMonth(down.date)}` } : null,
      ].filter(Boolean),
      note: 'The companion\'s own estimate, not a real valuation.',
    });
  }

  // The coverage, and the game everyone talked about.
  const shows = inSeason.reduce((n, b) => n + b.episodes.length, 0);
  const papers = inSeason.reduce((n, b) => n + b.articles.length, 0);
  const posts = inSeason.reduce((n, b) => n + b.social.length, 0);
  const loud = games.reduce((p, b) => (b.social.length > p.social.length ? b : p));
  const head = loud.articles.find((a) => a.headline)?.headline || '';
  add({
    kind: 'media', tone: 'media', kicker: 'In the media', big: grouped(posts), unit: word(posts, 'post'),
    line: `${plural(shows, 'TV show')} and ${plural(papers, 'article')} about you.`,
    sub: `Most talked about: v ${short(loud.match.opponent)}, ${dayMonth(loud.date)}.`, bundleId: loud.id,
    quote: head ? { text: head, label: 'Simulated headline' } : null,
  });

  // The trouble.
  const inc = inSeason.flatMap((b) => b.incidents || []);
  const notes = inSeason.flatMap((b) => b.notices || []);
  const count = (f) => inc.filter(f).length;
  const nCount = (k) => notes.filter((x) => x.kind === k).length;
  const trouble = [
    ['🚪', count((x) => x.kind === 'walkout'), (n) => `Walked out of ${plural(n, 'interview')}`],
    ['🌶️', count((x) => x.kind === 'answer' && x.heat >= 2), (n) => `${plural(n, 'answer')} that made headlines`],
    ['🔥', count((x) => x.kind === 'reply' && x.heat >= 2), (n) => `${plural(n, 'reply', 'replies')} that blew up online`],
    ['🟥', t.red, (n) => `Sent off ${times(n)}`],
    ['💸', nCount('fine') + nCount('charge'), (n) => `Fined or charged ${times(n)}`],
    ['🤐', nCount('ban'), (n) => `Kept away from the press ${times(n)}`],
    ['📝', nCount('apologised'), (n) => `${plural(n, 'public apology', 'public apologies')}`],
  ].filter(([, n]) => n > 0);
  if (trouble.length) {
    const total = trouble.reduce((n, [, k]) => n + k, 0);
    add({ kind: 'trouble', tone: 'trouble', kicker: 'Off the pitch', big: String(total), unit: word(total, 'thing to explain', 'things to explain'), line: pick('trouble'), list: trouble.map(([icon, n, f]) => ({ icon, text: f(n) })) });
  }

  // Messages from home: the family chat and Mum.
  if (phone) {
    const home = phone.threads.filter((x) => x.id === 'family' || x.id === 'mum').flatMap((x) => x.messages).filter((x) => x.from !== 'me' && seasonOf(x.date) === season);
    if (home.length >= 3) {
      const voice = home.filter((x) => x.kind === 'voice').length;
      const missed = home.filter((x) => x.kind === 'missed').reduce((n, x) => n + (x.calls || 1), 0);
      const by = new Map();
      for (const x of home) by.set(x.who, (by.get(x.who) || 0) + 1);
      const [who, n] = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
      add({
        kind: 'phone', tone: 'phone', kicker: 'Messages from home', big: String(home.length), unit: word(home.length, 'message'),
        line: [voice ? plural(voice, 'voice note') : '', missed ? plural(missed, 'missed call') : ''].filter(Boolean).join(' and ') || 'Every one of them read.',
        sub: `Biggest fan: ${who} (${plural(n, 'message')}).`,
      });
    }
  }

  // The silverware, then the badges picked up along the way.
  const cups = cabinet ? cabinet.trophies.filter((x) => x.group === season) : [];
  if (cups.length) {
    const named = { 2: 'The double.', 3: 'The treble.', 4: 'The quadruple.' };
    add({
      kind: 'silverware', tone: 'gold', kicker: 'Silverware', big: String(cups.length), unit: word(cups.length, 'trophy', 'trophies'),
      line: named[Math.min(cups.length, 4)] || `${list(cups.map((x) => x.name))}.`,
      list: cups.map((x) => ({ trophy: x, text: x.name, sub: x.detail || fullDate(x.date) })),
    });
  }
  if (badges.length) {
    const secret = badges.filter((x) => x.secret).length;
    add({ kind: 'badges', tone: 'pitch', kicker: 'Badges', big: String(badges.length), unit: word(badges.length, 'badge'), line: cups.length ? 'And these along the way.' : 'Earned this season.', icons: badges.map((x) => x.icon), sub: secret ? `${plural(secret, 'secret one')} among them.` : '' });
  }

  add({ kind: 'outro', tone: 'kit', kicker: done ? 'That was' : 'So far', big: season, line: done ? pick('outroDone') : pick('outroOn'), sub: 'Made from the games and news you logged: a career simulation.' });
  return { season, done, cards };
}
