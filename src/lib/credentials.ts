import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#%&_";
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

export function generate12CharPassword(): string {
  const picked = [
    UPPER[crypto.randomInt(UPPER.length)],
    LOWER[crypto.randomInt(LOWER.length)],
    DIGITS[crypto.randomInt(DIGITS.length)],
    SYMBOLS[crypto.randomInt(SYMBOLS.length)],
  ];
  while (picked.length < 12) {
    picked.push(ALL_CHARS[crypto.randomInt(ALL_CHARS.length)]);
  }
  for (let i = picked.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = picked[i];
    picked[i] = picked[j];
    picked[j] = tmp;
  }
  return picked.join("");
}

export function generateUnique10DigitLoginId(db: DatabaseSync): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    const firstDigit = String(crypto.randomInt(1, 10));
    const rest = String(crypto.randomInt(0, 1_000_000_000)).padStart(9, "0");
    const candidate = `${firstDigit}${rest}`;
    const inUser = db
      .prepare(`SELECT id FROM "user" WHERE "loginId" = ?`)
      .get(candidate) as { id: string } | undefined;
    const inStudent = db
      .prepare(`SELECT id FROM students WHERE login_id = ?`)
      .get(candidate) as { id: string } | undefined;
    if (!inUser && !inStudent) {
      return candidate;
    }
  }
  throw new Error("Unable to allocate unique 10-digit Login ID");
}

export function generateInstitutionCode(institutionName: string): string {
  const words = institutionName
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join("")
      : (words[0] || "CMP").slice(0, 3).padEnd(3, "X");
  const num = crypto.randomInt(1000, 9999);
  return `CF-${initials}-${num}`;
}

export function slugifyInstitution(institutionName: string): string {
  const base = institutionName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base || "campus"}-${suffix}`;
}
