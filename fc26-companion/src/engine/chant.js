// Fan chants: once the player gives the fans something to sing about, the stands make up a song.
// Each spell at a club gets its own (a new club's fans need a reason first), and the national
// team's fans make one of their own. The words are original, from the templates below, and the
// fans who sing them are fictional: a career simulation, never a real chant and never about
// anyone but the player.
import { mediaName, firstNameOf, nationInfo, roleGroup, compInfo, pronouns, isCleanSheet } from './career.js';
import { findClubByName } from './registry.js';
import { rngFor } from './rng.js';
import { ordinal, cap } from './util.js';

export const CHANT_LABEL = 'Simulated chant';

const short = (name) => findClubByName(name)?.short || name;

// What each kind of goal sounds like from the stands.
const GOAL_LINE = {
  header: (c) => `${c.He} ${c.v('rises', 'rise')} like a rocket and ${c.v('buries', 'bury')} it with ${c.his} head`,
  'long-range': (c) => `From thirty yards the net is shaking, ${c.he} ${c.v('doesn’t', 'don’t')} need to get close`,
  'free-kick': (c) => `Give ${c.him} a free kick and it’s flying in the top corner`,
  penalty: () => 'Spot kick, cool as you like, the keeper’s going the wrong way',
  'tap-in': (c) => `Right place, right time, ${c.hes} always there`,
  volley: () => 'On the volley, off the laces, sweet as you like',
  solo: () => 'Past one, past two, past the lot of them',
  chip: () => 'A little chip over the keeper, cheeky as you like',
  'one-on-one': () => 'One on one, and the keeper’s got no chance',
  bicycle: (c) => `Upside down and in it goes, ${c.he} ${c.v('scores', 'score')} them in the air`,
  rebound: (c) => `It comes back off the keeper and ${c.hes} there first`,
};
const SAVE_LINES = [
  () => 'Fingertips, knees and elbows, nothing’s going in',
  (c) => `${c.He} ${c.v('saves', 'save')} it with ${c.his} hands, ${c.he} ${c.v('saves', 'save')} it with ${c.his} face`,
  (c) => `Shoot all night if you like, ${c.he}’ll stop the lot`,
];
const DEF_LINES = [
  (c) => `${c.He} ${c.v('wins', 'win')} every header, ${c.he} ${c.v('blocks', 'block')} every shot`,
  (c) => `Strikers come and strikers go, ${c.he} ${c.v('stops', 'stop')} the lot`,
];
const MID_LINES = [
  (c) => `${c.He} ${c.v('runs', 'run')} the midfield, ${c.he} ${c.v('runs', 'run')} the show`,
  (c) => `${c.He} ${c.v('sets', 'set')} them up and we knock them in`,
];

// The songs: two lines that rhyme, the line about how the player plays, then the name.
const CLUB_SONGS = [
  (c) => [`Oh ${c.name}, oh ${c.name}, the ${c.demonym} sensation,`, `${c.He} came to ${c.team} and lit up the nation,`, c.play, `${c.name}! ${c.name}! ${c.name}!`],
  (c) => [c.num ? `Number ${c.num}, number ${c.num},` : `Here comes ${c.name}, here comes ${c.name},`, `the ${c.team} fans are having fun,`, c.play, `${c.name}, ${c.name}, the chosen one!`],
  (c) => [`${c.name}’s magic, ${c.name}’s class,`, `watch ${c.him} glide across the grass,`, c.play, `${c.team}, sing it, ${c.name}’s here at last!`],
  (c) => [`We’ve got ${c.name}, ${c.first} ${c.name},`, `${c.he} ${c.v('plays', 'play')} this game like it’s a dream,`, c.play, c.num ? `the best number ${c.num} we’ve ever seen!` : 'the best we’ve ever seen!'],
  (c) => [`Who’s that scoring? ${c.name}!`, `Who’s that soaring? ${c.name}!`, c.play, `Sing it loud, ${c.team}, ${c.name}’s the name!`],
];
const KEEPER_SONGS = [
  (c) => [`${c.name} in the net, nothing’s getting by,`, `${c.name} in the net, watch ${c.him} fly,`, c.play, `${c.name}! ${c.name}! Reach for the sky!`],
  (c) => ['Hands like glue and a heart like a lion,', `${c.name}’s the wall that ${c.team} rely on,`, c.play, `${c.name}, ${c.name}, keep on flying!`],
];
const DEFENDER_SONGS = [
  (c) => [`${c.name} at the back, they won’t get through,`, `${c.name} at the back, ${c.team} through and through,`, c.play, `${c.name}, ${c.name}, we love you!`],
  (c) => [`Big ${c.name}, ${c.name}, ${c.he} ${c.v('wins', 'win')} every fight,`, `${c.name} at the back and ${c.team} sleep tight,`, c.play, `${c.name}, ${c.name}, every Saturday night!`],
];
const NATION_SONGS = [
  (c) => ['Wave the flag and sing it loud,', `${c.name}, ${c.name}, you make us proud,`, c.play, `the ${c.demonym} star above the crowd!`],
  (c) => [`${c.demonym} hearts are beating fast,`, `${c.name} is here, ${c.name} at last,`, c.play, `${c.name}! ${c.name}! Built to last!`],
];

// Shirt numbers are sung in words: "number nine".
const UNITS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function sungNumber(n) {
  const x = Number(n);
  if (!Number.isInteger(x) || x < 1 || x > 99) return '';
  if (x < 20) return UNITS[x];
  return TENS[Math.floor(x / 10)] + (x % 10 ? `-${UNITS[x % 10]}` : '');
}

const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const ord = (n) => ORD[n] || ordinal(n);

// Every chant of the career, in the order the fans first sang them.
export function chantsFor(state, world) {
  const pr = pronouns(state);
  const role = roleGroup(state.player.position);
  const nat = nationInfo(state);
  const base = {
    name: mediaName(state), first: firstNameOf(state), demonym: nat.demonym || nat.name,
    num: sungNumber(state.player.number),
    he: pr.he, him: pr.him, his: pr.his, He: pr.He, hes: pr.hes.replace("'", '’'), v: (one, many) => (state.player.pronoun === 'they' ? many : one),
  };
  const out = [];
  const spells = new Map(); // per team: what the player has done for it so far
  for (const b of world.bundles) {
    if (b.kind !== 'match' || !b.match.played) continue;
    const m = b.match;
    const intl = compInfo(m).isIntl;
    const team = intl ? (b.club || { name: nat.name, short: nat.name }) : (b.playerClub || b.club);
    const key = intl ? 'nation' : `club:${team?.id || team?.name}`;
    if (out.some((x) => x.key === key)) continue;
    const s = spells.get(key) || { games: 0, goals: 0, assists: 0, motm: 0, cs: 0, types: new Map() };
    s.games += 1;
    s.goals += m.goals.length;
    s.assists += m.assists.length;
    if (m.motm) s.motm += 1;
    const cs = isCleanSheet(m) && (role === 'gk' || role === 'def');
    if (cs) s.cs += 1;
    for (const g of m.goals) s.types.set(g.type || 'other', (s.types.get(g.type || 'other') || 0) + 1);
    spells.set(key, s);
    // A reason to sing: a hat-trick at once; otherwise enough done over a few games (for a
    // country, the first goal, or a keeper's clean sheet in a game that counts).
    const opp = short(m.opponent);
    let why = '';
    if (m.goals.length >= 3) why = `Hat-trick v ${opp}`;
    else if (intl) {
      if (m.goals.length && s.goals === m.goals.length) why = `First international goal, v ${opp}`;
      else if (role === 'gk' && cs && m.comp !== 'intl-friendly') why = `Clean sheet v ${opp}`;
    } else {
      const per = { att: 1, mid: 1.5, def: 2.5, gk: 5 }[role] ?? 1;
      const points = s.goals * per + s.assists * 0.6 + s.motm + s.cs * (role === 'gk' ? 1 : role === 'def' ? 0.7 : 0);
      const moment = m.goals.length || m.assists.length || m.motm || cs;
      if (s.games >= 3 && points >= 5 && moment) {
        if (m.goals.length) why = `${cap(ord(s.goals))} goal for ${team.short || team.name}, v ${opp}`;
        else if (m.motm) why = `Player of the Match v ${opp}`;
        else if (cs) why = `Clean sheet number ${s.cs}, v ${opp}`;
        else why = `Assist v ${opp}`;
      }
    }
    if (!why) continue;
    // How the player plays, as the stands put it: the hat-trick itself, the favourite finish, or
    // what keepers, defenders and midfielders are known for.
    const rng = rngFor(state.seed, 'chant', key);
    const fav = [...s.types.entries()].filter(([t]) => GOAL_LINE[t]).sort((a, b2) => b2[1] - a[1])[0]?.[0];
    const c = { ...base, team: team.short || team.name };
    if (m.goals.length >= 3) c.play = `Three past ${opp} and ${c.he} ${c.v('wants', 'want')} more`;
    else if (role === 'gk') c.play = rng.pick(SAVE_LINES)(c);
    else if (role === 'def' && !fav) c.play = rng.pick(DEF_LINES)(c);
    else if (fav) c.play = GOAL_LINE[fav](c);
    else c.play = rng.pick(MID_LINES)(c);
    c.play += ',';
    const songs = intl ? NATION_SONGS : role === 'gk' ? KEEPER_SONGS : role === 'def' ? DEFENDER_SONGS : CLUB_SONGS;
    out.push({
      id: `chant-${b.id}`, key, team: intl ? 'nation' : 'club', teamName: team.name, teamShort: team.short || team.name,
      bundleId: b.id, date: b.date, why, lines: rng.pick(songs)(c),
    });
  }
  return out;
}

// The chant first sung at a game, if one was.
export const chantAt = (chants, bundleId) => chants.find((x) => x.bundleId === bundleId) || null;
