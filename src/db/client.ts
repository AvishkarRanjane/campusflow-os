import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA_DDL } from "./schema-ddl";

declare global {
  var __campusflowDb: DatabaseSync | undefined;
  var __campusflowDbPath: string | undefined;
}

export function resolveDbPath(): string {
  const configured = process.env.CAMPUSFLOW_DB_PATH?.trim() || "";
  if (configured === ":memory:") return configured;
  if (configured && path.isAbsolute(configured)) return configured;
  if (process.env.VERCEL === "1") {
    return "/tmp/campusflow.db";
  }
  const rel = configured.replace(/^\.?\//, "") || "data/campusflow.db";
  return path.join(/*turbopackIgnore: true*/ process.cwd(), rel);
}

export function applySchema(db: DatabaseSync): void {
  const schemaPath = path.join(/*turbopackIgnore: true*/ process.cwd(), "src", "db", "schema.sql");
  const ddl = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, "utf8") : SCHEMA_DDL;
  db.exec(ddl);
  migrateSchemaColumns(db);
}

function migrateSchemaColumns(db: DatabaseSync): void {
  const hasColumn = (table: string, col: string) => {
    const cols = db.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>;
    return cols.some((c) => c.name === col);
  };
  const addIfMissing = (table: string, col: string, ddlCol: string) => {
    if (!hasColumn(table, col)) {
      db.exec(`ALTER TABLE "${table}" ADD COLUMN ${ddlCol};`);
    }
  };

  addIfMissing("user", "loginId", `"loginId" TEXT`);
  addIfMissing("user", "mustChangePassword", `"mustChangePassword" INTEGER NOT NULL DEFAULT 0`);
  addIfMissing("user", "mobileNumber", `"mobileNumber" TEXT NOT NULL DEFAULT ''`);
  addIfMissing("user", "isActive", `"isActive" INTEGER NOT NULL DEFAULT 1`);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_loginId" ON "user"("loginId") WHERE "loginId" IS NOT NULL;`);

  addIfMissing("institutions", "address", `address TEXT NOT NULL DEFAULT ''`);
  addIfMissing("institutions", "website", `website TEXT NOT NULL DEFAULT ''`);
  addIfMissing("institutions", "principal_name", `principal_name TEXT NOT NULL DEFAULT ''`);
  addIfMissing("institutions", "academic_year", `academic_year TEXT NOT NULL DEFAULT '2026-27'`);
  addIfMissing("institutions", "logo_data_url", `logo_data_url TEXT NOT NULL DEFAULT ''`);
  addIfMissing("institutions", "institution_code", `institution_code TEXT NOT NULL DEFAULT ''`);

  addIfMissing("institution_memberships", "mobile_number", `mobile_number TEXT NOT NULL DEFAULT ''`);

  addIfMissing("students", "date_of_birth", `date_of_birth TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "gender", `gender TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "address", `address TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "parent_name", `parent_name TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "parent_mobile", `parent_mobile TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "parent_email", `parent_email TEXT NOT NULL DEFAULT ''`);
  addIfMissing("students", "login_id", `login_id TEXT NOT NULL DEFAULT ''`);
}

export function getDb(): DatabaseSync {
  const targetPath = resolveDbPath();
  if (globalThis.__campusflowDb && globalThis.__campusflowDbPath === targetPath) {
    return globalThis.__campusflowDb;
  }

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  if (targetPath !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  db.exec("PRAGMA busy_timeout = 15000;");
  db.exec("PRAGMA foreign_keys = ON;");
  applySchema(db);

  globalThis.__campusflowDb = db;
  globalThis.__campusflowDbPath = targetPath;
  return db;
}

export function createTestDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  applySchema(db);
  return db;
}

export function queryAll<T = Record<string, unknown>>(
  db: DatabaseSync,
  sql: string,
  params: SQLInputValue[] = [],
): T[] {
  const stmt = db.prepare(sql);
  return stmt.all(...params).map((row) => ({ ...(row as Record<string, unknown>) })) as T[];
}

export function queryOne<T = Record<string, unknown>>(
  db: DatabaseSync,
  sql: string,
  params: SQLInputValue[] = [],
): T | undefined {
  const stmt = db.prepare(sql);
  const row = stmt.get(...params);
  return row ? ({ ...(row as Record<string, unknown>) } as T) : undefined;
}

export function execute(
  db: DatabaseSync,
  sql: string,
  params: SQLInputValue[] = [],
) {
  const stmt = db.prepare(sql);
  return stmt.run(...params);
}

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function uid(prefix = "id"): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
