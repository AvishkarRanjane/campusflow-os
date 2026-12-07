import { getDb } from "./client";
import { seedDatabase } from "./seed-data";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const db = getDb();
      await seedDatabase(db);
    })();
  }
  await seedPromise;
}
