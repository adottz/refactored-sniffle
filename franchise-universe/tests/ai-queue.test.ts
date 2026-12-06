/**
 * The AI article queue with a stand-in provider: rewrites are applied only
 * when they pass the fact guard, failures leave the deterministic text, stale
 * jobs are skipped, and a rewrite can be reverted.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { AiConfig } from "@/lib/server/ai/config";
import type { AiProvider, GenerateArgs, GenerateResult } from "@/lib/server/ai/provider";
import { AI_MAX_ATTEMPTS, enqueueArticleRewrites, processArticleQueue, revertArticleRewrite } from "@/lib/server/ai/queue";
import { createTestDb } from "./helpers/test-db";
import { day, game, liveArticles, log, makeUniverse, run, type Universe } from "./helpers/universe";

const ON: AiConfig = { provider: "anthropic", model: "test-model", effort: "low", maxJobs: 10, configured: true, reason: null, credentialSource: "ANTHROPIC_API_KEY" };
const OFF: AiConfig = { ...ON, provider: "none", configured: false, reason: "No AI provider configured.", credentialSource: null };

type Draft = { headline: string; subheadline: string | null; body: string };

/** A provider that answers with whatever `respond` returns for the draft it was sent. */
class FakeProvider implements AiProvider {
  readonly name = "fake";
  readonly model = "test-model";
  calls = 0;
  constructor(private respond: (draft: Draft) => Draft | Error) {}
  async generate<T>(args: GenerateArgs<T>): Promise<GenerateResult<T>> {
    this.calls++;
    const draft = (JSON.parse(args.prompt) as { draft: Draft }).draft;
    const out = this.respond(draft);
    if (out instanceof Error) throw out;
    return { data: args.schema.parse(out), inputTokens: 100, outputTokens: 50, model: this.model };
  }
}

/** A faithful restyle: same facts, different wording. */
const restyle = (d: Draft): Draft => ({ headline: d.headline, subheadline: d.subheadline, body: `${d.body}\n\nIt was that kind of day at the ballpark.` });

let db: PrismaClient;
let cleanup: () => Promise<void>;
let u: Universe;
let articleId: string;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  u = await makeUniverse(db);
  await run(db, u);
  await log(db, u, game(day(0), u.teams.NYY, 5, 2));
  const recap = (await liveArticles(db, u.franchiseId, "recap:"))[0];
  articleId = recap.id;
});

afterEach(async () => {
  await cleanup();
});

const article = () => db.article.findUniqueOrThrow({ where: { id: articleId } });
const jobs = () => db.aiGeneration.findMany({ where: { franchiseId: u.franchiseId, targetId: articleId }, orderBy: { createdAt: "asc" } });

describe("queueing", () => {
  it("queues nothing when no provider is configured or the universe has AI switched off", async () => {
    expect(await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: OFF })).toBe(0);
    await db.franchiseSettings.update({ where: { franchiseId: u.franchiseId }, data: { aiArticles: false } });
    expect(await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON })).toBe(0);
    await db.franchiseSettings.update({ where: { franchiseId: u.franchiseId }, data: { aiArticles: true, aiMode: "OFF" } });
    expect(await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON })).toBe(0);
    expect(await jobs()).toHaveLength(0);
    expect((await article()).aiStatus).toBe("NONE");
  });

  it("queues an article once for the same text, and nothing runs without a provider", async () => {
    expect(await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON })).toBe(1);
    expect(await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON })).toBe(0);
    expect((await article()).aiStatus).toBe("PENDING");
    const result = await processArticleQueue(db, u.franchiseId, { provider: null, cfg: ON });
    expect(result).toEqual({ done: 0, rejected: 0, failed: 0, retrying: 0, skipped: 0 });
    expect((await jobs())[0].status).toBe("PENDING");
  });
});

describe("processing", () => {
  it("applies a faithful rewrite and records it", async () => {
    const before = await article();
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    const result = await processArticleQueue(db, u.franchiseId, { provider: new FakeProvider(restyle), cfg: ON });
    expect(result.done).toBe(1);
    const after = await article();
    expect(after.body).toBe(`${before.body}\n\nIt was that kind of day at the ballpark.`);
    expect(after.generator).toBe("ai:test-model");
    expect(after.aiStatus).toBe("DONE");
    const [job] = await jobs();
    expect(job.status).toBe("DONE");
    expect(job.inputTokens).toBe(100);
    expect(job.attempts).toBe(1);
  });

  it("rejects a rewrite that invents facts and keeps the deterministic text", async () => {
    const before = await article();
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    const inventive = new FakeProvider((d) => ({ ...d, body: `${d.body}\n\nThe crowd of 41,212 saw Mookie Pemberton homer twice, and he said "we were locked in."` }));
    const result = await processArticleQueue(db, u.franchiseId, { provider: inventive, cfg: ON });
    expect(result.rejected).toBe(1);
    const after = await article();
    expect(after.body).toBe(before.body);
    expect(after.generator).toBe("deterministic");
    expect(after.aiStatus).toBe("FAILED");
    const [job] = await jobs();
    expect(job.status).toBe("FAILED");
    expect(job.error).toMatch(/fact guard/);
    expect(job.error).toMatch(/41212|41,212|number/);
    expect(job.error).toMatch(/names or places not in the facts: Mookie/);
    expect(job.error).toMatch(/quotation/);
    expect(job.error).toMatch(/gendered/);
  });

  it("keeps the draft's headline when the rewrite's headline can't be checked", async () => {
    const before = await article();
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    const loose = new FakeProvider((d) => ({ headline: "Thunderous Night in the Bronx", subheadline: null, body: `${d.body}\n\nIt was that kind of day at the ballpark.` }));
    const result = await processArticleQueue(db, u.franchiseId, { provider: loose, cfg: ON });
    expect(result.done).toBe(1);
    const after = await article();
    expect(after.headline).toBe(before.headline);
    expect(after.body).toBe(`${before.body}\n\nIt was that kind of day at the ballpark.`);
    expect(after.generator).toBe("ai:test-model");
    // Reverting still works: the applied text is what the job recorded.
    expect(await revertArticleRewrite(db, u.franchiseId, articleId)).toBe(true);
    expect((await article()).body).toBe(before.body);
  });

  it("retries a provider error, then gives up and keeps the deterministic text", async () => {
    const before = await article();
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    const broken = new FakeProvider(() => new Error("connection reset"));
    for (let i = 1; i < AI_MAX_ATTEMPTS; i++) {
      const r = await processArticleQueue(db, u.franchiseId, { provider: broken, cfg: ON });
      expect(r.retrying).toBe(1);
      expect((await jobs())[0].status).toBe("PENDING");
    }
    const last = await processArticleQueue(db, u.franchiseId, { provider: broken, cfg: ON });
    expect(last.failed).toBe(1);
    expect(broken.calls).toBe(AI_MAX_ATTEMPTS);
    const [job] = await jobs();
    expect(job.status).toBe("FAILED");
    expect(job.error).toBe("connection reset");
    const after = await article();
    expect(after.body).toBe(before.body);
    expect(after.aiStatus).toBe("FAILED");
  });

  it("skips a job whose article changed or was retracted before it ran", async () => {
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    // The game is corrected: the recap is replaced by a new version, the old one retracted.
    const g = await db.game.findFirstOrThrow({ where: { franchiseId: u.franchiseId } });
    await log(db, u, game(day(0), u.teams.NYY, 2, 5), { gameId: g.id });
    const provider = new FakeProvider(restyle);
    const result = await processArticleQueue(db, u.franchiseId, { provider, cfg: ON });
    expect(result.skipped).toBe(1);
    expect(provider.calls).toBe(0);
    expect((await jobs())[0].error).toMatch(/retracted/);
  });

  it("reverts an applied rewrite to the original text", async () => {
    const before = await article();
    await enqueueArticleRewrites(db, u.franchiseId, [articleId], { cfg: ON });
    await processArticleQueue(db, u.franchiseId, { provider: new FakeProvider(restyle), cfg: ON });
    expect(await revertArticleRewrite(db, u.franchiseId, articleId)).toBe(true);
    const after = await article();
    expect(after.body).toBe(before.body);
    expect(after.headline).toBe(before.headline);
    expect(after.generator).toBe("deterministic");
    expect(after.aiStatus).toBe("REVERTED");
    expect(await revertArticleRewrite(db, u.franchiseId, articleId)).toBe(false);
  });

  it("an in-place update of a rewritten article puts it back in the queue", async () => {
    // Three wins over the Yankees, then a road game: the sweep is detected late
    // and the third recap is updated in place.
    await log(db, u, game(day(1), u.teams.NYY, 6, 3));
    const { gameId } = await log(db, u, game(day(2), u.teams.NYY, 4, 3));
    const third = (await liveArticles(db, u.franchiseId, `recap:${gameId}#`))[0];
    await enqueueArticleRewrites(db, u.franchiseId, [third.id], { cfg: ON });
    await processArticleQueue(db, u.franchiseId, { provider: new FakeProvider(restyle), cfg: ON });
    expect((await db.article.findUniqueOrThrow({ where: { id: third.id } })).generator).toBe("ai:test-model");

    const { summary } = await log(db, u, game(day(3), u.teams.TB, 1, 11, { isHome: false }));
    const refreshed = await db.article.findUniqueOrThrow({ where: { id: third.id } });
    expect(refreshed.generator).toBe("deterministic");
    expect(refreshed.aiStatus).toBe("NONE");
    expect(summary!.aiCandidates).toContain(third.id);
  });
});
