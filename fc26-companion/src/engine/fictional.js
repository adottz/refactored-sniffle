// Fictional accounts. Every account here is invented for the simulation and labelled
// "Fictional account" wherever it appears. None has an @handle: an invented handle could
// belong to a real person or account, so only verified handles are ever shown. Real people never get simulated posts; real
// organisations (clubs, competitions) appear only as "Simulated post" cards with factual
// in-career updates, and only with a handle when that handle was verified.
import { slug } from './util.js';

export const FICTIONAL = [
  { fictional: true, id: 'halfspace', name: 'Halfspace Ledger', handle: null, kind: 'stats', platforms: ['x'], followers: 412000, since: 2019,
    bio: 'Numbers from every European game. No opinions, just data.', purpose: 'Stats account: accurate on numbers, never gives opinions.', reliability: 'stats' },
  { fictional: true, id: 'relayroom', name: 'Relay Room FC', handle: null, kind: 'aggregator', platforms: ['x', 'instagram'], followers: 1300000, since: 2017,
    bio: 'Football news, fast. We relay what others report.', purpose: 'Aggregator: relays other outlets and accounts, sometimes before checking.', reliability: 'aggregator' },
  { fictional: true, id: 'stoppage', name: 'Stoppage Time Memes', handle: null, kind: 'meme', platforms: ['x', 'instagram', 'tiktok'], followers: 2400000, since: 2016,
    bio: 'Football, but funny. Mostly.', purpose: 'Meme account: entertainment first.', reliability: 'fan_media' },
  { fictional: true, id: 'whisperline', name: 'WhisperLine', handle: null, kind: 'itk', platforms: ['x'], followers: 96000, since: 2021,
    bio: 'Transfer whispers. Trust the process.', purpose: '"In the know" account: unsourced rumours, sometimes right, often not.', reliability: 'rumour' },
  { fictional: true, id: 'pressingtrap', name: 'Pressing Trap', handle: null, kind: 'creator', platforms: ['x', 'youtube'], followers: 230000, since: 2020,
    bio: 'Tactics breakdowns without the shouting.', purpose: 'Independent tactics creator.', reliability: 'opinion' },
  { fictional: true, id: 'ninetyedits', name: 'Ninety Edits', handle: null, kind: 'edits', platforms: ['tiktok', 'instagram'], followers: 880000, since: 2022,
    bio: 'Edits. Music. Football.', purpose: 'Edits and clips account.', reliability: 'fan_media' },
  { fictional: true, id: 'terraceview', name: 'Terrace View TV', handle: null, kind: 'creator', platforms: ['youtube'], followers: 540000, since: 2018,
    bio: 'Fan reactions, watchalongs, hot takes.', purpose: 'Fan-reaction channel.', reliability: 'fan_media' },
];

const FAN_SIZE = { giant: 640000, elite: 380000, big: 150000, mid: 42000, lower: 9000 };

export function fanAccount(club) {
  return {
    fictional: true, id: `fan-${club.id}`, name: `${club.short} Faithful`, handle: null, kind: 'fan', platforms: ['x', 'instagram'],
    followers: FAN_SIZE[club.tier] || 42000, since: 2015, bio: `Supporting ${club.short} home and away.`,
    purpose: `${club.short} fan account: passionate, partisan.`, reliability: 'fan_media',
  };
}

export function fanChannel(club) {
  return {
    fictional: true, id: `pod-${club.id}`, name: `${club.short} Matchday Pod`, handle: null, kind: 'creator', platforms: ['youtube'],
    followers: Math.round((FAN_SIZE[club.tier] || 42000) * 0.6), since: 2019, bio: `Post-match reaction for ${club.short} fans.`,
    purpose: `${club.short} fan channel.`, reliability: 'fan_media',
  };
}

export function rivalAccount(name) {
  return {
    fictional: true, id: `rival-${slug(name)}`, name: `${name} Terrace Talk`, handle: null, kind: 'rival', platforms: ['x'],
    followers: 120000, since: 2018, bio: `${name} till I die.`, purpose: `${name} fan account: rival supporters.`, reliability: 'fan_media',
  };
}

export function nationAccount(nation) {
  const es = nation.language === 'es';
  const name = nation.id === 'DO' ? 'Dominicanos en Europa' : es ? `${nation.name} en Europa` : `${nation.name} Abroad`;
  return {
    fictional: true, id: `nation-${slug(nation.id)}`, name, handle: null, kind: 'nationfans', platforms: ['x', 'instagram'],
    followers: nation.depth >= 0.85 ? 58000 : 210000, since: 2020,
    bio: nation.id === 'DO' ? 'Siguiendo a los dominicanos en el fútbol europeo.' : `Following ${nation.demonym} players around the world.`,
    purpose: `Tracks ${nation.demonym} players abroad.`, reliability: 'fan_media',
  };
}

export function supportersAccount(club) {
  return {
    fictional: true, id: `sup-${club.id}`, name: `${club.short} Supporters' Collective`, handle: null, kind: 'supporters', platforms: ['x'],
    followers: Math.round((FAN_SIZE[club.tier] || 42000) * 0.25), since: 2012, bio: 'Independent supporters\' group.',
    purpose: 'Supporters\' group: fan issues, away travel, atmosphere.', reliability: 'fan_media',
  };
}

const PRE = ['matchday', 'northstand', 'topbins', 'nutmeg', 'false9', 'backpost', 'farpost', 'tifo', 'boxtobox', 'halfway', 'pitchside', 'offside', 'volley', 'panenka', 'rabona', 'stoppage', 'counterpress', 'overlap', 'nearpost', 'byline'];
const SUF = ['_fc', '_takes', '92', '_xi', '07', '_10', '.fan', '_daily', '88', '_ultra', '_pod', '23', '_kid', '_view', '_9'];
export function fanName(rng) {
  return `${rng.pick(PRE)}${rng.pick(SUF)}`;
}

// A name that is not already in `taken` (a thread's commenters are different people).
export function freshFanName(rng, taken) {
  let name = fanName(rng);
  for (let i = 0; i < 20 && taken.has(name); i++) name = fanName(rng);
  taken.add(name);
  return name;
}

// Organisation accounts for simulated posts. Handles only when verified (ecosystems.json).
export function officialClubAccount(club, regClub) {
  const x = regClub?.handles?.x?.handle || null;
  const ig = regClub?.handles?.instagram?.handle || null;
  const igF = regClub?.handles?.instagram?.followers || null;
  const est = { giant: 100e6, elite: 40e6, big: 12e6, mid: 2e6, lower: 300e3 }[club.tier] || 2e6;
  return {
    id: `club-${club.id}`, name: club.name, handleX: x, handleIg: ig, kind: 'official', official: true,
    followersIg: igF || est, followersX: Math.round((igF || est) * 0.3), followersKnown: !!igF,
  };
}
