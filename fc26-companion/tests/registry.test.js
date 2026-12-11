// The verified registry: every real person, outlet, programme and rule carries sources and a
// date, and nothing refers to an entry that does not exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REG } from '../src/engine/registry.js';
import { isDate } from './helpers.js';

const raw = REG.raw;
const checked = raw.sourcesData.checked;
const categories = new Set(Object.keys(raw.outletsData.reliabilityCategories));

// Every "sources" list anywhere in a registry file, with where it was found.
function sourceRefs(value, path, out = []) {
  if (Array.isArray(value)) value.forEach((v, i) => sourceRefs(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'sources' && Array.isArray(v) && v.every((x) => typeof x === 'string')) v.forEach((id) => out.push({ id, path: `${path}.${k}` }));
      else sourceRefs(v, `${path}.${k}`, out);
    }
  }
  return out;
}

test('every registry file is dated', () => {
  assert.ok(isDate(checked), 'sources.json has no check date');
  for (const [name, data] of Object.entries({ people: raw.peopleData, outlets: raw.outletsData, ecosystems: raw.ecoData, procedures: raw.proceduresData, benchmarks: raw.benchmarksData, fame: raw.fameData })) {
    assert.ok(isDate(data.verified), `${name}.json has no verification date`);
    assert.ok(data.verified <= checked, `${name}.json is dated after the source check`);
  }
});

test('sources are complete, unique and not dated in the future', () => {
  const ids = new Set();
  for (const s of raw.sourcesData.sources) {
    assert.ok(!ids.has(s.id), `duplicate source ${s.id}`);
    ids.add(s.id);
    for (const f of ['title', 'publisher', 'url', 'kind']) assert.ok(s[f], `${s.id} has no ${f}`);
    assert.match(s.url, /^https:\/\//, `${s.id} url is not https`);
    if (s.published) {
      assert.match(s.published, /^\d{4}(-\d{2}(-\d{2})?)?$/, `${s.id} published date is malformed`);
      assert.ok(s.published <= checked, `${s.id} is dated after the check date`);
    }
  }
});

test('every source cited anywhere in the registry exists', () => {
  const files = { people: raw.peopleData, outlets: raw.outletsData, programs: raw.programsData, ecosystems: raw.ecoData, procedures: raw.proceduresData, benchmarks: raw.benchmarksData, fame: raw.fameData };
  let n = 0;
  for (const [name, data] of Object.entries(files)) {
    for (const ref of sourceRefs(data, name)) {
      n += 1;
      assert.ok(REG.sources.has(ref.id), `${ref.path} cites unknown source ${ref.id}`);
    }
  }
  assert.ok(n > 200, `expected the registry to cite its sources throughout, found ${n} citations`);
});

test('people: real roles only, each confirmed with a date and a source', () => {
  for (const p of REG.people.values()) {
    assert.ok(p.name && p.category, `${p.id} lacks a name or category`);
    assert.ok(categories.has(p.reliability), `${p.id} has unknown reliability ${p.reliability}`);
    assert.ok(p.sources?.length, `${p.id} has no sources`);
    assert.ok(p.roles?.length, `${p.id} has no role`);
    for (const r of p.roles) {
      assert.ok(REG.outlets.has(r.org), `${p.id}: role at unknown organisation ${r.org}`);
      assert.ok(r.title, `${p.id}: role without a title`);
      assert.ok(['current', 'occasional'].includes(r.status), `${p.id}: role status ${r.status}`);
      // As precise as the source allows: a day, a month or a year, never padded out to a full date.
      assert.match(String(r.lastConfirmed), /^\d{4}(-\d{2}(-\d{2})?)?$/, `${p.id}: role not confirmed with a date`);
      assert.ok(r.lastConfirmed <= checked, `${p.id}: role confirmed after the check date`);
      assert.ok(r.sources?.length, `${p.id}: role without a source`);
      for (const prog of r.programs || []) assert.ok(REG.programs.has(prog), `${p.id}: unknown programme ${prog}`);
    }
    for (const s of p.social || []) assert.ok(s.handle && s.sources?.length, `${p.id}: social handle without a source`);
    for (const flag of ['broadcast', 'interviewer', 'byline']) assert.equal(typeof p.sim[flag], 'boolean', `${p.id}: sim.${flag} is not set`);
  }
  assert.match(raw.peopleData.rules, /never get simulated social-media posts/);
});

test('outlets are typed, rated and sourced', () => {
  for (const o of REG.outlets.values()) {
    // "Independent journalist" is a placeholder for reporters without an employer, not an organisation.
    if (o.type === 'independent') { assert.ok(o.notes); continue; }
    for (const f of ['name', 'type', 'country', 'language']) assert.ok(o[f], `${o.id} has no ${f}`);
    assert.ok(categories.has(o.reliability), `${o.id} has unknown reliability ${o.reliability}`);
    assert.ok(o.sources?.length, `${o.id} has no sources`);
  }
});

test('programmes: real networks, verified line-ups, every member holds a matching role', () => {
  const comps = new Set([...REG.leagues.keys(), ...REG.competitions.keys()]);
  for (const prog of REG.programs.values()) {
    assert.ok(REG.outlets.has(prog.network), `${prog.id}: unknown network ${prog.network}`);
    assert.ok(['current', 'ended'].includes(prog.status), `${prog.id}: status ${prog.status}`);
    assert.ok(prog.sources?.length, `${prog.id} has no sources`);
    for (const c of prog.competitions || []) assert.ok(comps.has(c), `${prog.id}: unknown competition ${c}`);
    for (const id of [...(prog.host || []), ...(prog.regulars || []), ...(prog.occasional || []), ...(prog.reporters || [])]) {
      const p = REG.people.get(id);
      assert.ok(p, `${prog.id}: unknown person ${id}`);
      assert.ok(p.roles.some((r) => (r.programs || []).includes(prog.id) || r.org === prog.network), `${prog.id}: ${id} holds no role on this programme or at ${prog.network}`);
    }
  }
  assert.equal(REG.programs.get('bbc-football-focus').status, 'ended');
});

test('clubs, leagues and nations point only at registry entries', () => {
  for (const c of REG.clubs.values()) {
    assert.ok(REG.leagues.has(c.league), `${c.id}: unknown league`);
    assert.ok(REG.tiers[c.tier], `${c.id}: unknown tier`);
    for (const o of c.outlets || []) assert.ok(REG.outlets.has(o), `${c.id}: unknown outlet ${o}`);
    for (const p of c.reporters || []) assert.ok(REG.people.has(p), `${c.id}: unknown reporter ${p}`);
    for (const [platform, h] of Object.entries(c.handles || {})) assert.ok(h.handle?.startsWith('@') && h.sources?.length, `${c.id}: ${platform} handle without a source`);
  }
  for (const l of REG.leagues.values()) {
    for (const o of l.press || []) assert.ok(REG.outlets.has(o), `${l.id}: unknown outlet ${o}`);
    for (const p of l.programs || []) assert.ok(REG.programs.has(p), `${l.id}: unknown programme ${p}`);
    for (const p of l.writers || []) assert.ok(REG.people.has(p), `${l.id}: unknown writer ${p}`);
  }
  for (const n of REG.nations.values()) {
    assert.ok(n.depth >= 0 && n.depth <= 1, `${n.id}: depth out of range`);
    for (const o of n.outlets || []) assert.ok(REG.outlets.has(o), `${n.id}: unknown outlet ${o}`);
    for (const p of n.writers || []) assert.ok(REG.people.has(p), `${n.id}: unknown writer ${p}`);
    // A nation's name and demonym need no citation; any real-world claim about it does.
    if (n.realWorld || n.federation) assert.ok(n.sources?.length, `${n.id} makes real-world claims without sources`);
  }
});

test('matchday procedures: every written rule cites the regulation', () => {
  const basis = raw.proceduresData.basis;
  for (const [key, set] of Object.entries(raw.proceduresData.sets)) {
    assert.ok(set.name, `${key} has no name`);
    for (const s of set.steps) {
      assert.ok(['before', 'during', 'after', 'next'].includes(s.phase), `${key}/${s.id}: phase ${s.phase}`);
      assert.equal(typeof s.at, 'number', `${key}/${s.id}: no time`);
      assert.ok(basis[s.basis], `${key}/${s.id}: unknown basis ${s.basis}`);
      if (s.basis === 'regulation' || s.basis === 'reported') assert.ok(s.sources?.length, `${key}/${s.id}: a ${s.basis} step without a source`);
      assert.ok(s.detail, `${key}/${s.id}: no explanation`);
    }
  }
  // UEFA 2026/27, Article 80: the post-match press conference starts no later than 20 minutes after full time.
  const presser = raw.proceduresData.sets.ucl.steps.find((s) => s.id === 'ft-presser');
  assert.equal(presser.rel, 'ft');
  assert.ok(presser.at <= 20);
  assert.ok(presser.sources.includes('uefa-art80'));
});
