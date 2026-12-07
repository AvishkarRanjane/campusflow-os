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
