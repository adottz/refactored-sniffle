// The owner's rules for real people, checked on everything the engine generates for the
// sample career and three variants of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REG, canAppear } from '../src/engine/registry.js';
import { SIM, RUMOR, FACT, SIM_BROADCAST_NOTE, SIM_INTERVIEW_NOTE, SIM_INTERVIEW_NOTE_UNNAMED, SIM_ARTICLE_NOTE, SIM_LIVE_NOTE, SIM_PANEL_NOTE, SIM_PANEL_LIVE_NOTE } from '../src/engine/labels.js';
import { compInfo } from '../src/engine/career.js';
import { sample, variant, world, preview, items } from './helpers.js';

const careers = {
  sample: sample(),
  she: variant((s) => { s.player.pronoun = 'she'; }),
  they: variant((s) => { s.player.pronoun = 'they'; }),
  'no official posts': variant((s) => { s.settings.officialPosts = false; }),
};
const worlds = Object.entries(careers).map(([name, s]) => {
  const w = world(s);
  return { name, w, pv: preview(w) };
});

// Everything generated, plus the preview of the next fixture.
function* everything({ w, pv }) {
  yield* items(w);
  if (pv) {
    if (pv.pre) yield { kind: 'episode', item: pv.pre, bundle: { id: 'preview', match: pv.match } };
    if (pv.presser) yield { kind: 'interview', item: pv.presser, bundle: { id: 'preview', match: pv.match } };
    for (const p of pv.posts || []) yield { kind: 'post', item: p, bundle: { id: 'preview', match: pv.match } };
  }
}

const realNames = new Set([...REG.people.values()].flatMap((p) => [p.name, p.formerly].filter(Boolean)));
const verifiedHandles = new Set(
  [...REG.clubs.values(), ...REG.competitions.values()].flatMap((x) => Object.values(x.handles || {}).filter((h) => h.sources?.length).map((h) => h.handle)),
);
const rosterOf = (programId) => {
  const p = REG.programs.get(programId);
  return new Set([...(p.host || []), ...(p.regulars || []), ...(p.occasional || []), ...(p.reporters || [])]);
};

for (const ctx of worlds) {
  test(`${ctx.name}: real people never post on social media`, () => {
    for (const { kind, item, bundle } of everything(ctx)) {
      if (kind !== 'post') continue;
      const a = item.account;
      assert.ok(!REG.people.has(a.id), `${bundle.id}: a post comes from a real person's id (${a.id})`);
      assert.ok(!realNames.has(a.name), `${bundle.id}: a post is shown under a real person's name (${a.name})`);
      for (const c of item.comments || []) assert.ok(!realNames.has(c.user), `${bundle.id}: a comment is shown under a real person's name (${c.user})`);
    }
  });

  test(`${ctx.name}: every item is labelled as career simulation, never as fact`, () => {
    let n = 0;
    for (const { item, bundle } of everything(ctx)) {
      n += 1;
      assert.ok(item.labels?.includes(SIM), `${bundle.id}: ${item.id} has no "${SIM}" label`);
      assert.ok(!item.labels.includes(FACT), `${bundle.id}: ${item.id} is labelled as real-world fact`);
    }
    assert.ok(n > 300, `expected a full season of coverage, got ${n} items`);
  });

  test(`${ctx.name}: real people appear only in labelled simulations they are cleared for`, () => {
    for (const { kind, item, bundle } of everything(ctx)) {
      if (kind === 'episode') {
        assert.equal(item.note, SIM_BROADCAST_NOTE, `${item.id}: broadcast without the simulation note`);
        const roster = rosterOf(item.program);
        for (const id of item.cast) {
          assert.ok(REG.people.has(id), `${item.id}: cast member ${id} is not in the registry`);
          assert.ok(canAppear(id, 'broadcast'), `${item.id}: ${id} is not cleared for simulated broadcasts`);
          assert.ok(roster.has(id), `${item.id}: ${id} is not on the verified line-up of ${item.program}`);
        }
        for (const seg of item.segments) {
          for (const line of seg.lines) {
            // 'system' lines are the app's own notes ("waiting for your answers"), spoken by nobody.
            const ok = line.who === 'player' || line.who === 'system' || (typeof line.who === 'object' && line.who?.fictional) || item.cast.includes(line.who);
            assert.ok(ok, `${item.id}: a line is spoken by ${JSON.stringify(line.who)}, who is not in the cast`);
          }
        }
      }
      if (kind === 'article' && item.byline) {
        assert.ok(canAppear(item.byline, 'byline'), `${bundle.id}: ${item.byline} is not cleared for simulated bylines`);
        assert.equal(item.note, SIM_ARTICLE_NOTE, `${item.id}: bylined article without the simulation note`);
      }
      if (kind === 'interview' && item.kind === 'panel') {
        // The UCL Today desk talking to the player: a simulated broadcast, so every panellist must
        // be cleared for simulated broadcasts and on the show's verified line-up.
        const roster = rosterOf('ucl-today');
        assert.ok(item.panel?.length, `${item.id}: a panel chat without a panel`);
        for (const id of item.panel) {
          assert.ok(canAppear(id, 'broadcast'), `${item.id}: ${id} is not cleared for simulated broadcasts`);
          assert.ok(roster.has(id), `${item.id}: ${id} is not on the UCL Today line-up`);
        }
        assert.equal(item.interviewer, null);
        assert.equal(item.note, item.live ? SIM_PANEL_LIVE_NOTE : SIM_PANEL_NOTE);
      } else if (kind === 'interview' && item.live) {
        assert.equal(item.note, SIM_LIVE_NOTE, `${item.id}: a live interview without the live note`);
        if (item.interviewer) assert.ok(canAppear(item.interviewer, 'interviewer'), `${item.id}: ${item.interviewer} is not cleared to interview`);
      } else if (kind === 'interview') {
        if (item.interviewer) {
          assert.ok(canAppear(item.interviewer, 'interviewer'), `${item.id}: ${item.interviewer} is not cleared to interview`);
          assert.equal(item.note, SIM_INTERVIEW_NOTE);
        } else {
          assert.equal(item.note, SIM_INTERVIEW_NOTE_UNNAMED);
        }
      }
    }
  });

  test(`${ctx.name}: rumours come only from fictional accounts`, () => {
    let rumours = 0;
    for (const { kind, item, bundle } of everything(ctx)) {
      if (!item.labels.includes(RUMOR)) continue;
      rumours += 1;
      assert.equal(kind, 'post', `${bundle.id}: ${item.id} is a ${kind} labelled as rumour`);
      assert.equal(item.account.fictional, true, `${bundle.id}: rumour from a non-fictional account`);
    }
    assert.ok(rumours > 0, 'the sample career has logged transfer interest, so some rumours are expected');
  });

  test(`${ctx.name}: fictional accounts never show a handle; official handles are verified`, () => {
    for (const { kind, item, bundle } of everything(ctx)) {
      if (kind !== 'post') continue;
      const a = item.account;
      if (a.fictional) assert.equal(a.handle ?? null, null, `${bundle.id}: fictional account ${a.name} shows a handle`);
      if (a.official && a.handle) assert.ok(verifiedHandles.has(a.handle), `${bundle.id}: ${a.handle} is not a verified handle in the registry`);
      assert.ok(a.fictional || a.official || a.player, `${bundle.id}: account ${a.name} is neither fictional, official nor the player`);
    }
  });

  test(`${ctx.name}: transfer reports with a real byline say they are not real news`, () => {
    for (const { kind, item, bundle } of everything(ctx)) {
      if (kind !== 'article' || item.kind !== 'transfer' || !item.byline) continue;
      assert.ok(item.body.some((t) => t.includes('it is not real transfer news')), `${bundle.id}: transfer report by ${item.byline} lacks the disclaimer`);
    }
  });

  test(`${ctx.name}: only current programmes are simulated, each in its own competition`, () => {
    for (const { kind, item, bundle } of everything(ctx)) {
      if (kind !== 'episode') continue;
      const prog = REG.programs.get(item.program);
      assert.ok(prog, `${item.id}: unknown programme ${item.program}`);
      assert.equal(prog.status, 'current', `${item.id}: ${prog.name} is not a current programme`);
      assert.notEqual(item.program, 'bbc-football-focus');
      const m = bundle.match;
      if (!m) continue;
      const ci = compInfo(m);
      if (item.program === 'ucl-today') assert.ok(ci.isUCL, `${item.id}: UCL Today outside the Champions League`);
      if (ci.isIntl) assert.fail(`${item.id}: ${prog.name} covers a national-team game`);
    }
  });
}

test('turning official posts off removes every club and competition post', () => {
  const ctx = worlds.find((x) => x.name === 'no official posts');
  for (const { kind, item } of everything(ctx)) if (kind === 'post') assert.ok(!item.account.official, `${item.id} is an official post`);
  const on = worlds.find((x) => x.name === 'sample');
  assert.ok([...everything(on)].some(({ kind, item }) => kind === 'post' && item.account.official), 'the sample should have official posts');
});
