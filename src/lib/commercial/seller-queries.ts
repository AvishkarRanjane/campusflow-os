import { connection } from "next/server";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getSellerSession } from "@/lib/auth-helpers";

export async function getSellerPanelData() {
  await connection();
  await ensureSeeded();
  const seller = await getSellerSession();
  if (!seller) return null;

  const db = getDb();
  const institutions = queryAll<{
    id: string; slug: string; name: string; short_code: string; institution_type: string;
    academic_mode: string; status: string; deployment_type: string; city: string; state: string;
    account_manager: string; setup_completed: number; custom_domain: string; created_at: string;
  }>(db, `SELECT * FROM institutions ORDER BY created_at DESC`);

  const requests = queryAll<{
    id: string; request_code: string; institution_name: string; institution_type: string;
    contact_person: string; official_email: string; contact_number: string; city: string; state: string;
    student_range: string; staff_range: string; current_system: string; required_modules_json: string;
    deployment_preference: string; additional_requirements: string; status: string;
    assigned_manager: string; internal_notes: string; info_prompt: string; applicant_reply: string;
    provisioned_institution_id: string | null; created_at: string;
  }>(db, `SELECT * FROM institution_requests ORDER BY created_at DESC`);

  const demos = queryAll<{
    id: string; institution_name: string; contact_email: string; scheduled_at: string;
    demo_token: string; demo_mode: string; expires_at: string; status: string;
  }>(db, `SELECT * FROM demo_bookings ORDER BY created_at DESC`);

  const plans = queryAll<{
    id: string; slug: string; name: string; target_customer: string; monthly_price: number;
    annual_price: number; self_hosted_price: number; setup_fee: number; student_limit: number;
    staff_limit: number; storage_gb: number; support_sla: string;
  }>(db, `SELECT * FROM pricing_plans ORDER BY sort_order ASC`);

  const proposals = queryAll<{
    id: string; request_id: string; proposal_code: string; plan_slug: string; billing_cycle: string;
    deployment_type: string; total_amount: number; status: string; valid_until: string;
    institution_name: string;
  }>(
    db,
    `SELECT p.*, r.institution_name FROM proposals p JOIN institution_requests r ON r.id = p.request_id ORDER BY p.created_at DESC`,
  );

  const subscriptions = queryAll<{
    id: string; institution_id: string; plan_slug: string; status: string; billing_cycle: string;
    renewal_date: string; student_limit: number; staff_limit: number; institution_name: string;
  }>(
    db,
    `SELECT s.*, i.name AS institution_name FROM subscriptions s JOIN institutions i ON i.id = s.institution_id`,
  );

  const licenses = queryAll<{
    id: string; license_key: string; institution_id: string; deployment_type: string;
    enabled_modules_json: string; student_limit: number; issued_at: string; expires_at: string;
    grace_ends_at: string; status: string; institution_name: string;
  }>(
    db,
    `SELECT l.*, i.name AS institution_name FROM licenses l JOIN institutions i ON i.id = l.institution_id ORDER BY l.issued_at DESC`,
  );

  const deployments = queryAll<{
    id: string; institution_id: string; deployment_type: string; target_url: string;
    release_version: string; status: string; logs_json: string; institution_name: string;
  }>(
    db,
    `SELECT d.*, i.name AS institution_name FROM deployment_jobs d JOIN institutions i ON i.id = d.institution_id ORDER BY d.created_at DESC`,
  );

  const downloadTokens = queryAll<{
    id: string; token: string; institution_id: string; release_version: string;
    license_key: string; expires_at: string; used_count: number; max_uses: number;
  }>(db, `SELECT * FROM download_tokens ORDER BY created_at DESC LIMIT 20`);

  const releases = queryAll<{
    id: string; version: string; title: string; release_notes: string;
    security_patch: number; compatibility_notes: string; package_sha256: string;
    is_current: number; released_at: string;
  }>(db, `SELECT * FROM software_releases ORDER BY released_at DESC`);

  const invoices = queryAll<{
    id: string; invoice_code: string; customer_name: string; subtotal: number;
    gst_amount: number; total_amount: number; status: string; payment_method: string;
    transaction_ref: string; paid_at: string | null; created_at: string;
  }>(db, `SELECT * FROM invoices ORDER BY created_at DESC`);

  const onboarding = queryAll<{
    id: string; institution_id: string; step_key: string; title: string;
    completed: number; notes: string; verified_by: string; institution_name: string;
  }>(
    db,
    `SELECT o.*, i.name AS institution_name FROM onboarding_checklists o JOIN institutions i ON i.id = o.institution_id ORDER BY o.institution_id, o.sort_order ASC`,
  );

  const tickets = queryAll<{
    id: string; ticket_code: string; requester_email: string; category: string;
    priority: string; subject: string; description: string; status: string; assigned_to: string;
    messages_json: string; created_at: string;
  }>(db, `SELECT * FROM support_tickets ORDER BY created_at DESC`);

  const leads = queryAll<{
    id: string; source_type: string; name: string; email: string; phone: string;
    organization: string; inquiry_type: string; message: string; status: string; notes: string;
    created_at: string;
  }>(db, `SELECT * FROM sales_leads ORDER BY created_at DESC`);

  const heroBlock = queryOne<{ title: string; subtitle: string; payload_json: string }>(
    db,
    `SELECT title, subtitle, payload_json FROM cms_blocks WHERE block_key = 'homepage_hero'`,
  );

  const auditLogs = queryAll<{
    id: string; actor_user_id: string; actor_role: string; action: string;
    target_type: string; target_id: string; details_json: string; created_at: string;
  }>(db, `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40`);

  const sellerStaff = queryAll<{ id: string; name: string; email: string; platformRole: string; twoFactorEnabled: number }>(
    db,
    `SELECT id, name, email, platformRole, twoFactorEnabled FROM "user" WHERE platformRole IN ('SELLER_OWNER', 'SELLER_OPS')`,
  );

  return {
    seller,
    institutions,
    requests,
    demos,
    plans,
    proposals,
    subscriptions,
    licenses,
    deployments,
    downloadTokens,
    releases,
    invoices,
    onboarding,
    tickets,
    leads,
    heroBlock,
    auditLogs,
    sellerStaff,
  };
}
