import { defineConfig } from "prisma/config";
import { resolveDatabaseUrl } from "./src/lib/server/database-url";

// Prisma's CLI does not read .env by itself; load it when present.
try {
  process.loadEnvFile();
} catch {
  // No .env file: defaults apply.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: resolveDatabaseUrl() },
});
