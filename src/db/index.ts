import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * SQLite data layer.
 *
 * The development database is a single file (default `data/labformat.db`).
 * No external database server is required — set DATABASE_FILE only if you want
 * to store the file somewhere else (for example on a mounted volume).
 */

const databaseFile =
  process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "labformat.db");

mkdirSync(path.dirname(databaseFile), { recursive: true });

const globalForDb = globalThis as typeof globalThis & {
  __labformatSqlite?: Database.Database;
};

export const sqlite = globalForDb.__labformatSqlite ?? new Database(databaseFile);

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

if (process.env.NODE_ENV !== "production") {
  globalForDb.__labformatSqlite = sqlite;
}

export const db = drizzle(sqlite);

/**
 * Apply the committed SQL migrations once per process so a fresh clone works
 * without running an extra command. Migrations are recorded in SQLite, so this
 * is idempotent and safe on every start.
 */
let migrated = false;

export function ensureMigrated(): void {
  if (migrated) return;
  try {
    migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    migrated = true;
  } catch (error) {
    console.error("[db] Could not apply migrations:", error);
  }
}

ensureMigrated();
