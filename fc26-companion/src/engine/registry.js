// The verified registries (registry/*.json) and lookups over them.
import sourcesData from '../../registry/sources.json' with { type: 'json' };
import peopleData from '../../registry/people.json' with { type: 'json' };
import outletsData from '../../registry/outlets.json' with { type: 'json' };
import programsData from '../../registry/programs.json' with { type: 'json' };
import ecoData from '../../registry/ecosystems.json' with { type: 'json' };
import proceduresData from '../../registry/procedures.json' with { type: 'json' };
import benchmarksData from '../../registry/benchmarks.json' with { type: 'json' };
import fameData from '../../registry/fame.json' with { type: 'json' };

const byId = (arr) => new Map(arr.map((x) => [x.id, x]));

export const REG = {
  sources: byId(sourcesData.sources),
  people: byId(peopleData.people),
  outlets: byId(outletsData.outlets),
  programs: byId(programsData.programs),
  leagues: byId(ecoData.leagues),
  clubs: byId(ecoData.clubs),
  nations: byId(ecoData.nations),
  competitions: byId(ecoData.competitions),
  tiers: ecoData.tiers,
  derbies: ecoData.derbies,
  uclRights: ecoData.uclRightsByCountry,
  depthChoices: ecoData.depthChoices,
  procedures: proceduresData,
  benchmarks: benchmarksData,
  fame: fameData,
  meta: {
    sourcesChecked: sourcesData.checked,
    methodNote: sourcesData.method_note,
    peopleVerified: peopleData.verified,
    clubsNote: ecoData.clubsNote,
    peopleRules: peopleData.rules,
    reliability: outletsData.reliabilityCategories,
  },
  raw: { sourcesData, peopleData, outletsData, programsData, ecoData, proceduresData, benchmarksData, fameData },
};

export const person = (id) => REG.people.get(id) || null;
export const outlet = (id) => REG.outlets.get(id) || null;
export const program = (id) => REG.programs.get(id) || null;
export const source = (id) => REG.sources.get(id) || null;
export const club = (id) => REG.clubs.get(id) || null;
export const league = (id) => REG.leagues.get(id) || REG.leagues.get('other');
export const nation = (id) => REG.nations.get(id) || null;

export function firstName(personId) {
  const p = person(personId);
  return p ? p.name.split(' ')[0] : '';
}

// A person may appear in a given simulated role only if their registry entry allows it
// and their role is current (not 'unconfirmed').
export function canAppear(personId, role) {
  const p = person(personId);
  if (!p || !p.sim || !p.sim[role]) return false;
  return p.roles.some((r) => r.status === 'current' || r.status === 'occasional');
}

export function personOrg(personId) {
  const p = person(personId);
  if (!p) return null;
  const r = p.roles.find((x) => x.status !== 'unconfirmed') || p.roles[0];
  return r ? outlet(r.org) : null;
}

export function sourceList(ids) {
  return [...new Set(ids || [])].map(source).filter(Boolean);
}

export function derbyName(clubA, clubB) {
  if (!clubA || !clubB) return null;
  const hit = REG.derbies.pairs.find(([a, b]) => (a === clubA && b === clubB) || (a === clubB && b === clubA));
  return hit ? hit[2] : null;
}

// Match a typed opponent name to a registry club: its name, short name, id or a listed alias,
// ignoring case, accents and punctuation ("Atletico", "atlético", "Atleti" all match).
export const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Sorting by the club's own name without the letters that only say what kind of club it is
// ("FC Barcelona" under B, "1. FC Köln" under K, "LOSC Lille" under L).
const CLUB_PREFIX = new Set(['1', 'fc', 'afc', 'cf', 'sc', 'sv', 'rc', 'rcd', 'ca', 'as', 'ac', 'ss', 'us', 'ogc', 'aj', 'es', 'losc', 'tsg', 'vfb', 'rb', 'fsv']);
export function clubSortKey(name) {
  const words = fold(name).split(' ');
  while (words.length > 1 && CLUB_PREFIX.has(words[0])) words.shift();
  return words.join(' ');
}

export function findClubByName(name) {
  if (!name) return null;
  const n = fold(name);
  if (!n) return null;
  for (const c of REG.clubs.values()) {
    if ([c.name, c.short, c.id, ...(c.aliases || [])].some((x) => fold(x) === n)) return c;
  }
  return null;
}

export function benchmarkFact(id) {
  return REG.benchmarks.uclHatTricks.find((b) => b.id === id) || null;
}

export function panellistFacts(personId) {
  return REG.benchmarks.panellistFacts.filter((f) => f.person === personId);
}
