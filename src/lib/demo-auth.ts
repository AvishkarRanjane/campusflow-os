import crypto from "node:crypto";

declare global {
  var __campusflowRuntimeDemoSecrets:
    | {
        seller: string;
        customer: string;
        campus: string;
      }
    | undefined;
}

function deriveSecretFromAppKey(label: string): string | null {
  const baseKey =
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.CAMPUSFLOW_LICENSE_SECRET?.trim() ||
    "";
  if (!baseKey) return null;
  return crypto.createHmac("sha256", baseKey).update(label).digest("base64url").slice(0, 20);
}

function getRuntimeFallbackSecrets() {
  if (!globalThis.__campusflowRuntimeDemoSecrets) {
    globalThis.__campusflowRuntimeDemoSecrets = {
      seller: deriveSecretFromAppKey("demo-seller") || crypto.randomBytes(16).toString("hex"),
      customer: deriveSecretFromAppKey("demo-customer") || crypto.randomBytes(16).toString("hex"),
      campus: deriveSecretFromAppKey("demo-campus") || crypto.randomBytes(16).toString("hex"),
    };
  }
  return globalThis.__campusflowRuntimeDemoSecrets;
}

export function generateTemporaryPassword(): string {
  return crypto.randomBytes(12).toString("base64url");
}

export function getSeedRolePasswords(): {
  sellerPassword: string;
  customerPassword: string;
  campusPassword: string;
} {
  const runtimeFallback = getRuntimeFallbackSecrets();
  return {
    sellerPassword: process.env.DEMO_SELLER_PASSWORD?.trim() || runtimeFallback.seller,
    customerPassword: process.env.DEMO_CUSTOMER_PASSWORD?.trim() || runtimeFallback.customer,
    campusPassword: process.env.DEMO_CAMPUS_PASSWORD?.trim() || runtimeFallback.campus,
  };
}

export const SELLER_DEMO_EMAILS = new Set([
  "seller@campusflow.in",
  "ops@campusflow.in",
]);

export const CUSTOMER_DEMO_EMAILS = new Set([
  "director@nalanda-academy.edu.in",
]);

export const CAMPUS_DEMO_EMAILS = new Set([
  "admin@greenwood.edu.in",
  "principal@greenwood.edu.in",
  "teacher.ananya@greenwood.edu.in",
  "student.aarav@greenwood.edu.in",
  "parent.meera@greenwood.edu.in",
  "accountant@greenwood.edu.in",
  "admission@greenwood.edu.in",
  "registrar@greenwood.edu.in",
  "examclerk@greenwood.edu.in",
  "superintendent@greenwood.edu.in",
  "transport@greenwood.edu.in",
  "librarian@greenwood.edu.in",
  "inventory@greenwood.edu.in",
  "trustee@greenwood.edu.in",
  "hr@greenwood.edu.in",
  "admin@aurelia.edu.in",
  "principal@aurelia.edu.in",
  "faculty@aurelia.edu.in",
  "student.rohan@aurelia.edu.in",
]);

export function resolveDemoPasswordForEmail(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  const { sellerPassword, customerPassword, campusPassword } = getSeedRolePasswords();
  if (SELLER_DEMO_EMAILS.has(normalized)) return sellerPassword;
  if (CUSTOMER_DEMO_EMAILS.has(normalized)) return customerPassword;
  if (CAMPUS_DEMO_EMAILS.has(normalized)) return campusPassword;
  return null;
}

export function isDemoQuickLoginEnabled(): boolean {
  if (process.env.ENABLE_DEMO_QUICK_LOGIN === "false") return false;
  if (process.env.ENABLE_DEMO_QUICK_LOGIN === "true") return true;
  return process.env.NODE_ENV !== "production";
}
