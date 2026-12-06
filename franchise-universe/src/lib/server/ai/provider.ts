import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { aiConfig, type AiConfig } from "./config";

export interface GenerateArgs<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
  /** Abort after this many milliseconds (interactive calls use a short limit). */
  timeoutMs?: number;
}

export interface GenerateResult<T> {
  data: T;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export interface AiProvider {
  name: string;
  model: string;
  generate<T>(args: GenerateArgs<T>): Promise<GenerateResult<T>>;
}

export class AiUnavailableError extends Error {}

class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(private cfg: AiConfig) {
    // The SDK resolves credentials from the environment (ANTHROPIC_API_KEY,
    // ANTHROPIC_AUTH_TOKEN) or an `ant auth login` profile. Nothing is hardcoded.
    this.client = new Anthropic({ maxRetries: 2 });
  }

  get model() {
    return this.cfg.model;
  }

  async generate<T>(args: GenerateArgs<T>): Promise<GenerateResult<T>> {
    const response = await this.client.messages.parse(
      {
        model: this.cfg.model,
        max_tokens: args.maxTokens ?? 4000,
        system: args.system,
        messages: [{ role: "user", content: args.prompt }],
        output_config: { format: zodOutputFormat(args.schema as z.ZodType), effort: this.cfg.effort },
      },
      { timeout: args.timeoutMs ?? 90_000 },
    );
    if (response.stop_reason === "refusal") throw new AiUnavailableError("The model declined this request.");
    if (response.stop_reason === "max_tokens") throw new AiUnavailableError("The response was cut off (max tokens).");
    const parsed = response.parsed_output as T | null;
    if (parsed == null) throw new AiUnavailableError("The response did not match the expected format.");
    // Validate again with our own schema (defense in depth).
    const checked = args.schema.safeParse(parsed);
    if (!checked.success) throw new AiUnavailableError("The response failed schema validation.");
    return { data: checked.data, inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens, model: response.model };
  }
}

export function getProvider(cfg: AiConfig = aiConfig()): AiProvider | null {
  if (cfg.provider === "anthropic") return new AnthropicProvider(cfg);
  return null;
}

/** Turns any provider error into a short message safe to show and store. */
export function describeAiError(err: unknown): string {
  if (err instanceof AiUnavailableError) return err.message;
  if (err instanceof Anthropic.AuthenticationError) return "Authentication failed: check ANTHROPIC_API_KEY.";
  if (err instanceof Anthropic.PermissionDeniedError) return "The API key doesn't have access to this model.";
  if (err instanceof Anthropic.RateLimitError) return "Rate limited by the provider; will retry later.";
  if (err instanceof Anthropic.NotFoundError) return "Model not found: check ANTHROPIC_MODEL.";
  if (err instanceof Anthropic.BadRequestError) return "The provider rejected the request.";
  if (err instanceof Anthropic.APIConnectionTimeoutError) return "The provider timed out.";
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach the provider.";
  if (err instanceof Anthropic.APIError) return `Provider error (${err.status ?? "unknown"}).`;
  if (err instanceof Error) return err.message.slice(0, 200);
  return "Unknown error.";
}
