import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/** A Prisma client or an interactive-transaction client. Services take one of these. */
export type DbClient = PrismaClient | Prisma.TransactionClient;
