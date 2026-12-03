import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";

/**
 * Prisma client singleton.
 *
 * - Local / offline development: uses the bundled SQLite engine and
 *   `DATABASE_URL="file:./dev.db"` exactly as before.
 * - Production: when `TURSO_DATABASE_URL` is present, switches to the libSQL
 *   driver adapter so the same Prisma API runs against Turso.
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const log: Prisma.LogLevel[] =
  process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"];

function createPrismaClient(): PrismaClient {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();

  if (tursoUrl) {
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
    const adapter = new PrismaLibSQL({
      url: tursoUrl,
      ...(authToken ? { authToken } : {}),
    });

    return new PrismaClient({ adapter, log });
  }

  return new PrismaClient({ log });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
