import "server-only";

/**
 * AI provider configuration, read from environment variables only. Keys are
 * never stored in the database, never sent to the browser and never logged.
 *
 *   AI_PROVIDER        anthropic | none   (default: anthropic when ANTHROPIC_API_KEY
 *                                          or ANTHROPIC_AUTH_TOKEN is set, else none)
 *   ANTHROPIC_API_KEY  read by the Anthropic SDK itself
 *   ANTHROPIC_MODEL    default claude-opus-5-5
 *   AI_EFFORT          low | medium | high (default low: short rewrites)
 *   AI_MAX_JOBS        jobs processed per batch (default 4)
 *
 * Setting AI_PROVIDER=anthropic without a key also works when the machine is
 * signed in with `ant auth login`, which the SDK picks up on its own.
 */
export type AiProviderName = "anthropic" | "none";
export type AiEffort = "low" | "medium" | "high";

export interface AiConfig {
  provider: AiProviderName;
  model: string;
  effort: AiEffort;
  maxJobs: number;
  configured: boolean;
  /** Why AI is off, in plain words (shown in Settings). */
  reason: string | null;
  /** Where the credentials come from (never the value). */
  credentialSource: "ANTHROPIC_API_KEY" | "ANTHROPIC_AUTH_TOKEN" | "ant auth login profile" | null;
}

export function aiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const hasKey = Boolean(env.ANTHROPIC_API_KEY?.trim());
  const hasToken = Boolean(env.ANTHROPIC_AUTH_TOKEN?.trim());
  const raw = env.AI_PROVIDER?.trim().toLowerCase();
  const provider: AiProviderName = raw === "none" || raw === "off" ? "none" : raw === "anthropic" ? "anthropic" : hasKey || hasToken ? "anthropic" : "none";
  const effortRaw = env.AI_EFFORT?.trim().toLowerCase();
  const effort: AiEffort = effortRaw === "medium" || effortRaw === "high" ? effortRaw : "low";
  const maxJobs = Math.max(1, Math.min(20, Number(env.AI_MAX_JOBS) || 4));
  const model = env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";
  let reason: string | null = null;
  if (provider === "none") {
    reason = raw === "none" || raw === "off" ? "AI_PROVIDER is set to none." : "No AI provider configured (set ANTHROPIC_API_KEY, or AI_PROVIDER=anthropic after `ant auth login`).";
  }
  return {
    provider,
    model,
    effort,
    maxJobs,
    configured: provider !== "none",
    reason,
    credentialSource: provider === "none" ? null : hasKey ? "ANTHROPIC_API_KEY" : hasToken ? "ANTHROPIC_AUTH_TOKEN" : "ant auth login profile",
  };
}
