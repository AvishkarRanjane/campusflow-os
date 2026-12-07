import { getDb } from "./client";
import { seedDatabase } from "./seed-data";

declare global {
  var __campusflowSeedPromise: Promise<void> | undefined;
}

export async function ensureSeeded(): Promise<void> {
  if (!globalThis.__campusflowSeedPromise) {
    globalThis.__campusflowSeedPromise = (async () => {
      const db = getDb();
      await seedDatabase(db);
    })().catch((err) => {
      globalThis.__campusflowSeedPromise = undefined;
      throw err;
    });
  }
  await globalThis.__campusflowSeedPromise;
}
