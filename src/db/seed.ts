import { execute, getDb, queryAll } from "./client";
import { seedDatabase } from "./seed-data";

async function main() {
  const db = getDb();
  if (process.argv.includes("--reset")) {
    const tables = queryAll<{ name: string }>(
      db,
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
    );
    db.exec("PRAGMA foreign_keys = OFF;");
    for (const t of tables) {
      execute(db, `DELETE FROM "${t.name}"`);
    }
    db.exec("PRAGMA foreign_keys = ON;");
  }
  const result = await seedDatabase(db);
  console.log(result.seeded ? "CampusFlow OS database seeded successfully." : "CampusFlow OS database already seeded.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
