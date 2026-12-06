import "server-only";

/**
 * The optional AI layer for articles. The deterministic writer always
 * produces a complete article first; when AI is configured and switched on,
 * the article is queued for a rewrite in its journalist's voice. A rewrite is
 * used only if it passes schema validation and the fact guard (no new
 * numbers, names, quotes or attributions); otherwise the deterministic text
 * stays, and the reason is recorded on the job.
 *
 * Jobs are rows in AiGeneration. Each one remembers the exact draft it was
 * made from (`input`), so a job whose article changed in the meantime is
 * skipped, and an applied rewrite can be reverted to the original text.
 */
import type { DbClient } from "@/lib/server/db-types";
import { guardArticle } from "@/lib/engine/ai/guard";
import { articlePrompt, articleSystemPrompt, ArticleRewriteSchema, type ArticleRewriteInput } from "@/lib/engine/ai/prompts";
import { fixArticles } from "@/lib/util/grammar";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { aiConfig, type AiConfig } from "./config";
import { describeAiError, getProvider, type AiProvider } from "./provider";

/** A failed call is tried this many times in all before the job gives up. */
export const AI_MAX_ATTEMPTS = 3;

/** What a rewrite job was made from: enough to check staleness and to revert. */
interface ArticleJobInput {
  articleId: string;
  draft: { headline: string; subheadline: string | null; body: string };
  rewrite: ArticleRewriteInput;
}

type ArticleRow = {
  id: string;
  franchiseId: string;
  headline: string;
  subheadline: string | null;
  body: string;
  facts: string;
  basisNotes: string;
  type: string;
  retracted: boolean;
  generator: string;
  outlet: { name: string; focus: string; tagline: string } | null;
  author: { name: string; role: string; personality: string; voice: string } | null;
};

const ARTICLE_SELECT = {
  id: true,
  franchiseId: true,
  headline: true,
  subheadline: true,
  body: true,
  facts: true,
  basisNotes: true,
  type: true,
  retracted: true,
  generator: true,
  outlet: { select: { name: true, focus: true, tagline: true } },
  author: { select: { name: true, role: true, personality: true, voice: true } },
} as const;

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** The text a job compares against: if the article no longer reads like this, the job is stale. */
function contentHash(a: { headline: string; subheadline: string | null; body: string; facts: string }): string {
  return stableHash(canonicalJson({ headline: a.headline, subheadline: a.subheadline, body: a.body, facts: parseJson(a.facts, {}) }));
}

function rewriteInput(a: ArticleRow): ArticleRewriteInput {
  return {
    type: a.type,
    outlet: a.outlet ? { name: a.outlet.name, focus: a.outlet.focus, tagline: a.outlet.tagline } : null,
    author: a.author ? { name: a.author.name, role: a.author.role, personality: a.author.personality, voice: parseJson<string[]>(a.author.voice, []) } : null,
    headline: a.headline,
    subheadline: a.subheadline,
    body: a.body,
    facts: parseJson(a.facts, {}),
    basisNotes: parseJson<string[]>(a.basisNotes, []),
  };
}

export interface AiSwitch {
  /** True when articles get AI rewrites (provider configured and the franchise's settings allow it). */
  on: boolean;
  reason: string | null;
}

/** Whether this franchise's articles are rewritten: the provider must be configured and the settings must allow it. */
export async function articleAiSwitch(db: DbClient, franchiseId: string, cfg: AiConfig = aiConfig()): Promise<AiSwitch> {
  if (!cfg.configured) return { on: false, reason: cfg.reason };
  const settings = await db.franchiseSettings.findUnique({ where: { franchiseId }, select: { aiMode: true, aiArticles: true } });
  if (!settings || settings.aiMode === "OFF") return { on: false, reason: "AI is switched off in this universe's settings." };
  if (!settings.aiArticles) return { on: false, reason: "AI article rewrites are switched off in this universe's settings." };
  return { on: true, reason: null };
}

/**
 * Queues AI rewrites for the given articles (the engine's `aiCandidates`).
 * Does nothing when AI is off. An article already queued with the same text
 * isn't queued twice. Returns the number of jobs created.
 */
export async function enqueueArticleRewrites(db: DbClient, franchiseId: string, articleIds: string[], opts: { cfg?: AiConfig } = {}): Promise<number> {
  if (!articleIds.length) return 0;
  const sw = await articleAiSwitch(db, franchiseId, opts.cfg);
  if (!sw.on) return 0;
  const articles = (await db.article.findMany({ where: { franchiseId, id: { in: articleIds }, retracted: false }, select: ARTICLE_SELECT })) as ArticleRow[];
  let created = 0;
  for (const a of articles) {
    const hash = contentHash(a);
    const existing = await db.aiGeneration.findFirst({ where: { franchiseId, purpose: "ARTICLE", targetId: a.id, inputHash: hash, status: { in: ["PENDING", "RUNNING", "DONE"] } } });
    if (existing) continue;
    // An older pending job for this article is now stale.
    await db.aiGeneration.updateMany({ where: { franchiseId, purpose: "ARTICLE", targetId: a.id, status: "PENDING" }, data: { status: "SKIPPED", error: "The article changed before the rewrite ran." } });
    const input: ArticleJobInput = { articleId: a.id, draft: { headline: a.headline, subheadline: a.subheadline, body: a.body }, rewrite: rewriteInput(a) };
    await db.aiGeneration.create({ data: { franchiseId, purpose: "ARTICLE", targetId: a.id, status: "PENDING", inputHash: hash, input: JSON.stringify(input) } });
    await db.article.update({ where: { id: a.id }, data: { aiStatus: "PENDING" } });
    created++;
  }
  return created;
}

/** Every name the universe knows: a rewrite may use these and nothing else capitalized. */
export async function knownNames(db: DbClient, franchiseId: string): Promise<string[]> {
  const [franchise, players, teams, journalists, outlets] = await Promise.all([
    db.franchise.findUnique({ where: { id: franchiseId }, select: { managerName: true, saveName: true, frontOffice: { select: { ownerName: true, gmName: true } } } }),
    db.player.findMany({ where: { franchiseId }, select: { firstName: true, lastName: true, nickname: true } }),
    db.team.findMany({ where: { franchiseId }, select: { city: true, name: true, abbr: true } }),
    db.journalist.findMany({ where: { franchiseId }, select: { name: true } }),
    db.mediaOutlet.findMany({ where: { franchiseId }, select: { name: true } }),
  ]);
  const names: string[] = [];
  if (franchise) names.push(franchise.managerName, franchise.saveName, franchise.frontOffice?.ownerName ?? "", franchise.frontOffice?.gmName ?? "");
  for (const p of players) names.push(`${p.firstName} ${p.lastName}`, p.nickname ?? "");
  for (const t of teams) names.push(t.city, t.name, t.abbr);
  for (const j of journalists) names.push(j.name);
  for (const o of outlets) names.push(o.name);
  return names.filter((n) => n.trim());
}

export interface ProcessResult {
  done: number;
  rejected: number;
  failed: number;
  retrying: number;
  skipped: number;
}

/**
 * Runs up to `limit` pending rewrite jobs for a franchise. Without a provider
 * (AI not configured) nothing runs and pending jobs stay pending. Safe to call
 * repeatedly; each job is claimed before it runs.
 */
export async function processArticleQueue(db: DbClient, franchiseId: string, opts: { provider?: AiProvider | null; limit?: number; cfg?: AiConfig } = {}): Promise<ProcessResult> {
  const cfg = opts.cfg ?? aiConfig();
  const provider = opts.provider === undefined ? getProvider(cfg) : opts.provider;
  const result: ProcessResult = { done: 0, rejected: 0, failed: 0, retrying: 0, skipped: 0 };
  if (!provider) return result;
  const jobs = await db.aiGeneration.findMany({ where: { franchiseId, purpose: "ARTICLE", status: "PENDING" }, orderBy: { createdAt: "asc" }, take: opts.limit ?? cfg.maxJobs });
  if (!jobs.length) return result;
  const names = await knownNames(db, franchiseId);
  for (const job of jobs) {
    // Claim it: another caller that read the same row finds it no longer pending.
    const claimed = await db.aiGeneration.updateMany({ where: { id: job.id, status: "PENDING" }, data: { status: "RUNNING", attempts: job.attempts + 1, provider: provider.name, model: provider.model } });
    if (claimed.count === 0) continue;
    const input = parseJson<ArticleJobInput | null>(job.input, null);
    const article = job.targetId ? ((await db.article.findUnique({ where: { id: job.targetId }, select: ARTICLE_SELECT })) as ArticleRow | null) : null;
    if (!input || !article || article.retracted || contentHash(article) !== job.inputHash) {
      await db.aiGeneration.update({ where: { id: job.id }, data: { status: "SKIPPED", error: !article ? "The article no longer exists." : article.retracted ? "The article was retracted." : "The article changed before the rewrite ran." } });
      result.skipped++;
      continue;
    }

    let output: { headline: string; subheadline: string | null; body: string };
    let usage: { inputTokens: number; outputTokens: number; model: string };
    try {
      const r = await provider.generate({ system: articleSystemPrompt(), prompt: articlePrompt(input.rewrite), schema: ArticleRewriteSchema, maxTokens: 3000 });
      output = r.data;
      usage = { inputTokens: r.inputTokens, outputTokens: r.outputTokens, model: r.model };
    } catch (err) {
      const message = describeAiError(err);
      const final = job.attempts + 1 >= AI_MAX_ATTEMPTS;
      await db.aiGeneration.update({ where: { id: job.id }, data: { status: final ? "FAILED" : "PENDING", error: message } });
      if (final) {
        await db.article.update({ where: { id: article.id }, data: { aiStatus: "FAILED" } });
        result.failed++;
      } else result.retrying++;
      continue;
    }

    // The fact guard: the rewrite may restyle, never add.
    const guard = guardArticle(output, {
      draft: [input.draft.headline, input.draft.subheadline ?? "", input.draft.body].join("\n"),
      facts: input.rewrite.facts,
      knownNames: names,
    });
    if (!guard.ok) {
      await db.aiGeneration.update({
        where: { id: job.id },
        data: { status: "FAILED", error: `Rejected by the fact guard: ${guard.problems.join("; ")}`.slice(0, 1000), output: JSON.stringify(output), inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, model: usage.model },
      });
      await db.article.update({ where: { id: article.id }, data: { aiStatus: "FAILED" } });
      result.rejected++;
      continue;
    }

    // A title the guard couldn't check keeps the draft's wording.
    const clean = {
      headline: guard.keepDraftHeadline ? input.draft.headline : fixArticles(output.headline.trim()),
      subheadline: guard.keepDraftSubheadline ? input.draft.subheadline : output.subheadline?.trim() ? fixArticles(output.subheadline.trim()) : null,
      body: fixArticles(output.body.trim().replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n")),
    };
    // Apply only if the article still reads exactly as the job saw it.
    const applied = await db.article.updateMany({
      where: { id: article.id, headline: input.draft.headline, body: input.draft.body, retracted: false },
      data: { ...clean, generator: `ai:${usage.model}`, aiStatus: "DONE" },
    });
    if (applied.count === 0) {
      await db.aiGeneration.update({ where: { id: job.id }, data: { status: "SKIPPED", error: "The article changed while the rewrite ran." } });
      result.skipped++;
      continue;
    }
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "DONE", error: null, output: JSON.stringify(clean), inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, model: usage.model } });
    result.done++;
  }
  return result;
}

/**
 * Puts the deterministic text back on an AI-rewritten article (from the job
 * that rewrote it). Returns false when the article isn't an applied rewrite.
 */
export async function revertArticleRewrite(db: DbClient, franchiseId: string, articleId: string): Promise<boolean> {
  const article = await db.article.findUnique({ where: { id: articleId }, select: { franchiseId: true, generator: true, headline: true, subheadline: true, body: true } });
  if (!article || article.franchiseId !== franchiseId || !article.generator.startsWith("ai:")) return false;
  const job = await db.aiGeneration.findFirst({ where: { franchiseId, purpose: "ARTICLE", targetId: articleId, status: "DONE" }, orderBy: { updatedAt: "desc" } });
  const input = parseJson<ArticleJobInput | null>(job?.input, null);
  const out = parseJson<{ headline: string; body: string } | null>(job?.output, null);
  // Only the rewrite this job applied is reverted (not text the engine wrote since).
  if (!job || !input || !out || out.headline !== article.headline || out.body !== article.body) return false;
  await db.article.update({ where: { id: articleId }, data: { headline: input.draft.headline, subheadline: input.draft.subheadline, body: input.draft.body, generator: "deterministic", aiStatus: "REVERTED" } });
  return true;
}
