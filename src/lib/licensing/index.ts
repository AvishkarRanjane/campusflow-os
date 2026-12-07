import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { execute, nowIso, queryOne, uid } from "@/db/client";

declare global {
  var __campusflowDevLicenseSecret: string | undefined;
}

export function getLicenseSecret(): string {
  const configured = process.env.CAMPUSFLOW_LICENSE_SECRET?.trim();
  if (configured) return configured;
  if (!globalThis.__campusflowDevLicenseSecret) {
    globalThis.__campusflowDevLicenseSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__campusflowDevLicenseSecret;
}

export function signLicensePayload(
  licenseKey: string,
  institutionId: string,
  deploymentType: string,
  expiresAtIso: string,
): string {
  const payload = `${licenseKey}:${institutionId}:${deploymentType}:${expiresAtIso}`;
  return crypto.createHmac("sha256", getLicenseSecret()).update(payload).digest("hex");
}

export function verifyLicenseSignature(
  licenseKey: string,
  institutionId: string,
  deploymentType: string,
  expiresAtIso: string,
  signatureHash: string,
): boolean {
  const expected = signLicensePayload(licenseKey, institutionId, deploymentType, expiresAtIso);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export type LicenseStanding = "ACTIVE" | "GRACE_READ_WRITE" | "EXPIRED_READ_ONLY" | "REVOKED";

export interface LicenseEvaluation {
  standing: LicenseStanding;
  canWrite: boolean;
  canReadAndExport: boolean;
  daysRemaining: number;
  message: string;
}

export function evaluateLicenseStanding(
  license: { status: string; expires_at: string; grace_ends_at: string },
  nowDate = new Date(),
): LicenseEvaluation {
  if (license.status === "REVOKED") {
    return {
      standing: "REVOKED",
      canWrite: false,
      canReadAndExport: true,
      daysRemaining: 0,
      message: "License revoked. Institutional records remain exportable in read-only mode.",
    };
  }

  const nowMs = nowDate.getTime();
  const expMs = new Date(license.expires_at).getTime();
  const graceMs = new Date(license.grace_ends_at).getTime();
  const daysRemaining = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));

  if (nowMs <= expMs) {
    return {
      standing: "ACTIVE",
      canWrite: true,
      canReadAndExport: true,
      daysRemaining,
      message: daysRemaining <= 30 ? `Renewal due in ${daysRemaining} days.` : "License active.",
    };
  }

  if (nowMs <= graceMs) {
    const graceDays = Math.max(1, Math.ceil((graceMs - nowMs) / (1000 * 60 * 60 * 24)));
    return {
      standing: "GRACE_READ_WRITE",
      canWrite: true,
      canReadAndExport: true,
      daysRemaining: 0,
      message: `License expired — active contractual grace period (${graceDays} day(s) remaining).`,
    };
  }

  // Never silently delete or lock student records on expiry: switch to read-only + export
  return {
    standing: "EXPIRED_READ_ONLY",
    canWrite: false,
    canReadAndExport: true,
    daysRemaining: 0,
    message: "License past grace window. Portal is in read-only & full-data export transition mode.",
  };
}

export function createDownloadToken(
  db: DatabaseSync,
  params: {
    institutionId: string;
    releaseVersion: string;
    licenseKey: string;
    createdBy: string;
    ttlHours?: number;
    maxUses?: number;
  },
) {
  const token = `cfdl_${crypto.randomBytes(18).toString("hex")}`;
  const expiresAt = new Date(Date.now() + (params.ttlHours ?? 24) * 3600 * 1000).toISOString();
  const id = uid("dl");
  execute(
    db,
    `INSERT INTO download_tokens (id, token, institution_id, release_version, license_key, expires_at, used_count, max_uses, created_by, created_at)
     VALUES (?,?,?,?,?,?,0,?,?,?)`,
    [
      id,
      token,
      params.institutionId,
      params.releaseVersion,
      params.licenseKey,
      expiresAt,
      params.maxUses ?? 3,
      params.createdBy,
      nowIso(),
    ],
  );
  return { id, token, expiresAt, maxUses: params.maxUses ?? 3 };
}

export function verifyAndConsumeDownloadToken(
  db: DatabaseSync,
  token: string,
  nowDate = new Date(),
): {
  ok: true;
  institutionId: string;
  releaseVersion: string;
  licenseKey: string;
  remainingUses: number;
} | {
  ok: false;
  error: string;
} {
  const row = queryOne<{
    id: string;
    institution_id: string;
    release_version: string;
    license_key: string;
    expires_at: string;
    used_count: number;
    max_uses: number;
  }>(db, `SELECT * FROM download_tokens WHERE token = ?`, [token]);

  if (!row) {
    return { ok: false, error: "Invalid or unknown download token." };
  }
  if (new Date(row.expires_at).getTime() <= nowDate.getTime()) {
    return { ok: false, error: "Time-limited download link has expired. Request a new link from Seller Ops." };
  }
  if (row.used_count >= row.max_uses) {
    return { ok: false, error: "Maximum authorized package download attempts exceeded." };
  }

  execute(db, `UPDATE download_tokens SET used_count = used_count + 1 WHERE id = ?`, [row.id]);
  return {
    ok: true,
    institutionId: row.institution_id,
    releaseVersion: row.release_version,
    licenseKey: row.license_key,
    remainingUses: row.max_uses - (row.used_count + 1),
  };
}
