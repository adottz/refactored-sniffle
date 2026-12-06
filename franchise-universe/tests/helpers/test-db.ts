import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/**
 * A fresh SQLite database built from the real migration files, so tests run
 * against exactly the schema the app ships with.
 */
export async function createTestDb(): Promise<{ db: PrismaClient; file: string; cleanup: () => Promise<void> }> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fu-test-"));
  const file = path.join(dir, "test.db");
  const sqlite = new Database(file);
  const migrationsDir = path.resolve(__dirname, "../../prisma/migrations");
  const folders = fs
    .readdirSync(migrationsDir)
    .filter((f) => fs.statSync(path.join(migrationsDir, f)).isDirectory())
    .sort();
  for (const folder of folders) {
    sqlite.exec(fs.readFileSync(path.join(migrationsDir, folder, "migration.sql"), "utf8"));
  }
  sqlite.close();
  const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
  return {
    db,
    file,
    cleanup: async () => {
      await db.$disconnect();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
