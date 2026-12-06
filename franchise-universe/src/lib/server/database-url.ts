import fs from "node:fs";
import path from "node:path";

/**
 * Resolves the SQLite database location used by both the Prisma CLI
 * (prisma.config.ts) and the running app, so they always open the same file.
 *
 * DATABASE_URL may be "file:./relative/path.db" (resolved from the project
 * root, i.e. the working directory npm scripts run in) or an absolute path.
 * Defaults to ./data/franchise-universe.db and creates the folder if needed.
 */
export function resolveDatabaseFile(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.DATABASE_URL?.trim() || "file:./data/franchise-universe.db";
  const withoutScheme = raw.startsWith("file:") ? raw.slice("file:".length) : raw;
  // The location is chosen at runtime by design; tell the bundler not to trace it.
  const file = path.isAbsolute(withoutScheme)
    ? withoutScheme
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), withoutScheme);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

export function resolveDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  return `file:${resolveDatabaseFile(env)}`;
}
