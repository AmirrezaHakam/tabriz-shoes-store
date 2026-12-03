import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { createClient } from "@libsql/client";

/**
 * Applies every `prisma/migrations/<timestamp>/migration.sql` to Turso (or any
 * libSQL URL).
 * `prisma migrate deploy` cannot talk to `libsql://`, so this runner keeps its
 * own ledger in `_turso_migrations`. Each migration and its ledger entry are
 * committed in one libSQL transaction, and already-applied names are skipped,
 * which makes re-running the script safe.
 */

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", {
  info: () => {},
  error: console.error,
});

const MIGRATIONS_DIR = path.join(process.cwd(), "prisma", "migrations");
const MIGRATIONS_TABLE = "_turso_migrations";

type Migration = {
  name: string;
  sql: string;
};

function readMigrations(): Migration[] {
  if (!existsSync(MIGRATIONS_DIR)) {
    throw new Error(`Migrations directory not found: ${MIGRATIONS_DIR}`);
  }

  const migrations = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, "en"))
    .flatMap((name) => {
      const file = path.join(MIGRATIONS_DIR, name, "migration.sql");
      if (!existsSync(file)) return [];
      return [{ name, sql: readFileSync(file, "utf8") }];
    });

  if (migrations.length === 0) {
    throw new Error(`No migration.sql files found under ${MIGRATIONS_DIR}`);
  }

  return migrations;
}

async function main(): Promise<void> {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "TURSO_DATABASE_URL is not set. Add it to .env (or the shell) before running `npm run turso:push`.",
    );
  }

  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  const client = createClient({
    url,
    ...(authToken ? { authToken } : {}),
  });

  try {
    await client.execute(`
      CREATE TABLE IF NOT EXISTS "${MIGRATIONS_TABLE}" (
        "name" TEXT NOT NULL PRIMARY KEY,
        "appliedAt" TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    const appliedResult = await client.execute(
      `SELECT "name" FROM "${MIGRATIONS_TABLE}"`,
    );
    const applied = new Set(appliedResult.rows.map((row) => String(row.name)));
    const migrations = readMigrations();
    const pending = migrations.filter((migration) => !applied.has(migration.name));

    if (pending.length === 0) {
      console.log(`✓ Turso is up to date (${migrations.length} migrations already applied).`);
      return;
    }

    console.log(`Applying ${pending.length} migration(s) from ${MIGRATIONS_DIR}...`);

    for (const migration of pending) {
      const transaction = await client.transaction("write");
      try {
        await transaction.executeMultiple(migration.sql);
        await transaction.execute({
          sql: `INSERT INTO "${MIGRATIONS_TABLE}" ("name") VALUES (?)`,
          args: [migration.name],
        });
        await transaction.commit();
        console.log(`✓ ${migration.name}`);
      } catch (error) {
        await transaction.rollback().catch(() => undefined);
        throw error;
      } finally {
        transaction.close();
      }
    }

    console.log(`✓ Applied ${pending.length} migration(s) to Turso.`);
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error("✗ Turso push failed.");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
