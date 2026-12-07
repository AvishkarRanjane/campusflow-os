import crypto from "node:crypto";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { headers } from "next/headers";
import { getDb } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";

declare global {
  var __campusflowDevAuthSecret: string | undefined;
}

function resolveAuthSecret(): string {
  const configured = process.env.BETTER_AUTH_SECRET?.trim();
  if (configured) return configured;
  if (!globalThis.__campusflowDevAuthSecret) {
    globalThis.__campusflowDevAuthSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__campusflowDevAuthSecret;
}

function resolveAuthBaseUrl(): string {
  const explicit = process.env.BETTER_AUTH_URL?.trim();
  if (explicit) return explicit;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3100";
}

function resolveTrustedOrigins(): string[] {
  const origins = [
    "http://localhost:3100",
    "http://127.0.0.1:3100",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://*.vercel.app",
  ];
  if (process.env.BETTER_AUTH_URL) origins.push(process.env.BETTER_AUTH_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) origins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (process.env.VERCEL_URL) origins.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) origins.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  return Array.from(new Set(origins));
}

export const auth = betterAuth({
  appName: "CampusFlow OS",
  baseURL: resolveAuthBaseUrl(),
  trustedOrigins: resolveTrustedOrigins(),
  secret: resolveAuthSecret(),
  database: getDb(),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      platformRole: {
        type: "string",
        defaultValue: "CUSTOMER",
      },
      activeInstitutionId: {
        type: "string",
        required: false,
      },
      loginId: {
        type: "string",
        required: false,
      },
      mustChangePassword: {
        type: "number",
        defaultValue: 0,
      },
      mobileNumber: {
        type: "string",
        required: false,
      },
      isActive: {
        type: "number",
        defaultValue: 1,
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": {
        window: 10,
        max: 30,
      },
    },
  },
  plugins: [
    twoFactor({
      issuer: "CampusFlow OS",
    }),
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;

export async function getCurrentSession(): Promise<AuthSession | null> {
  await ensureSeeded();
  try {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    return session;
  } catch {
    return null;
  }
}
