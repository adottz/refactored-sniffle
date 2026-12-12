// Which real media cover this career right now, and why. Coverage starts with the club and
// widens with fame: league media, then international English-language media, then everyone.
// A player's own country covers them earlier when few of its players reach this level.
import { REG, league as regLeague, outlet, person, canAppear } from './registry.js';
import { clubAt, nationInfo } from './career.js';
import { stageOf } from './fame.js';
import { listJoin } from './util.js';

const INTERNATIONAL_OUTLETS = ['the-guardian', 'the-athletic', 'espn'];
const INTERNATIONAL_WRITERS = ['jonathan-wilson', 'david-ornstein'];
const TRANSFER_REPORTERS = ['david-ornstein', 'christian-falk', 'gianluca-di-marzio', 'fabrizio-romano', 'sami-mokbel'];

export function ecosystem(state, date, fs, opts = {}) {
  const club = clubAt(state, date);
  const lg = regLeague(club.league);
  const reg = club.custom ? null : REG.clubs.get(club.id);
  const nat = nationInfo(state);
  const stage = stageOf(fs.fame).id;
  const giant = club.tier === 'giant';
  const outlets = new Set();
  const programs = new Set();
  const writers = new Set();
  const reporters = new Set();
  const reasons = [];
  const names = (ids) => listJoin(ids.map((i) => outlet(i)?.name).filter(Boolean));

  // Club-specific outlets and correspondents
  if (reg) {
    if (giant || stage >= 2) {
      reg.outlets.forEach((o) => outlets.add(o));
      if (reg.outlets.length) reasons.push(`${names(reg.outlets)} follow ${club.short} closely.`);
    }
    if (giant || stage >= 2) reg.reporters.forEach((p) => reporters.add(p));
  }

  // League media
  if (lg.id !== 'other' && (stage >= 2 || giant)) {
    lg.press.forEach((o) => outlets.add(o));
    lg.programs.forEach((p) => programs.add(p));
    lg.writers.forEach((p) => writers.add(p));
    if (lg.press.length || lg.programs.length) reasons.push(`${lg.name} media now cover you.`);
  } else if (lg.id !== 'other' && stage < 2) {
    reasons.push(`${lg.name} national media mention you only on big days until you're better known.`);
  }
  if (lg.note) reasons.push(lg.note);

  // Your country's media: earlier when few of its players reach this level
  const natThreshold = nat.depth >= 0.85 ? 1 : nat.depth >= 0.45 ? 2 : 3;
  const natActive = stage >= natThreshold || opts.international;
  if (natActive && nat.outlets?.length) {
    nat.outlets.forEach((o) => outlets.add(o));
    (nat.writers || []).forEach((p) => writers.add(p));
    reasons.push(nat.depth >= 0.85
      ? `${names(nat.outlets)}: few ${nat.demonym} players reach this level, so your games are news at home.`
      : `${names(nat.outlets)} cover you as a ${nat.demonym} player.`);
  } else if (natActive && !nat.outlets?.length) {
    reasons.push(`Media in ${nat.name} follow you, but no outlet there is verified in the registry, so none is named.`);
  }

  // International English-language media from Breakout star up
  if (stage >= 3) {
    INTERNATIONAL_OUTLETS.forEach((o) => outlets.add(o));
    INTERNATIONAL_WRITERS.forEach((p) => writers.add(p));
    programs.add('espn-fc');
    reasons.push('International English-language media (The Guardian, The Athletic, ESPN FC) have followed you since your breakout.');
  }
  if (stage >= 5) {
    for (const l of REG.leagues.values()) l.press.forEach((o) => outlets.add(o));
    reasons.push('As a global superstar you make news in every major football country.');
  }

  // Champions League: CBS (US rights holder) and the main rights holder of the club's country
  const country = lg.country || club.country || '';
  const rights = REG.uclRights[country] || null;
  if (opts.ucl) {
    outlets.add('cbs-sports');
    programs.add('ucl-today');
    programs.add('golazo-show');
    reasons.push('CBS Sports holds the Champions League in the US: UCL Today covers every matchday.');
    if (rights?.main) {
      outlets.add(rights.main);
      reasons.push(`${outlet(rights.main).name} is the main Champions League rights holder in your club's country, so it gets your pitch-side interviews.`);
    }
  }
  if (nat.id === 'US' && stage >= 2) {
    outlets.add('cbs-sports');
    outlets.add('espn');
    programs.add('espn-fc');
  }

  // Transfer reporters appear only around logged transfer news (see news.js)
  const people = {
    writers: [...writers].filter((p) => canAppear(p, 'byline')),
    reporters: [...reporters].filter((p) => canAppear(p, 'byline') || canAppear(p, 'interviewer')),
    transfer: TRANSFER_REPORTERS.filter((p) => canAppear(p, 'byline')),
  };

  return {
    date,
    club,
    league: lg,
    nation: nat,
    stage,
    widening: ['local', 'local', 'league', 'international', 'international', 'global'][stage],
    outlets: [...outlets].filter((o) => outlet(o)),
    programs: [...programs],
    people,
    uclRights: rights,
    reasons,
  };
}

// The main Champions League rights holder for a club's country, as an interview partner.
export function mainRightsHolder(eco) {
  const r = eco.uclRights;
  if (r?.main) return { outlet: outlet(r.main), name: outlet(r.main).name };
  return { outlet: null, name: 'the main rights holder in your club\'s country' };
}

// Real reporters allowed to ask questions for an outlet (never invented).
export function interviewersFor(outletId) {
  const out = [];
  for (const p of REG.people.values()) {
    if (!canAppear(p.id, 'interviewer')) continue;
    if (p.roles.some((r) => r.org === outletId && r.status !== 'unconfirmed')) out.push(p.id);
  }
  return out;
}

export function describePerson(id) {
  const p = person(id);
  if (!p) return '';
  const r = p.roles.find((x) => x.status !== 'unconfirmed') || p.roles[0];
  return `${p.name}, ${r.title} (${outlet(r.org)?.name || r.org})`;
}
