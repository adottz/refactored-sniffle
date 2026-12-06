import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { resolveDatabaseUrl } from "./database-url";

function createClient(): PrismaClient {
  const adapter = new PrismaBetterSqlite3({ url: resolveDatabaseUrl(), timeout: 10_000 });
  const client = new PrismaClient({ adapter });
  // Write-ahead logging lets pages read while the engine writes. The setting
  // is stored in the database file, so running it again is harmless.
  void client.$queryRawUnsafe("PRAGMA journal_mode = WAL").catch(() => undefined);
  return client;
}

const globalForPrisma = globalThis as unknown as { __franchiseDb?: PrismaClient };

export const db: PrismaClient = globalForPrisma.__franchiseDb ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__franchiseDb = db;
}

export type Db = PrismaClient;
/** The client passed into interactive transactions. */
export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
