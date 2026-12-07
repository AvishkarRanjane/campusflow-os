import { connection } from "next/server";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getCustomerSession } from "@/lib/auth-helpers";

export async function getCustomerPortalData() {
  await connection();
  await ensureSeeded();
  const user = await getCustomerSession();
  if (!user) return null;

  const db = getDb();
  const requests = queryAll<{
    id: string;
    request_code: string;
    institution_name: string;
    institution_type: string;
    contact_person: string;
    official_email: string;
    contact_number: string;
    city: string;
    state: string;
    student_range: string;
    staff_range: string;
    current_system: string;
    required_modules_json: string;
    deployment_preference: string;
    additional_requirements: string;
    status: string;
    assigned_manager: string;
    info_prompt: string;
    applicant_reply: string;
    provisioned_institution_id: string | null;
    created_at: string;
    updated_at: string;
  }>(
    db,
    `SELECT * FROM institution_requests
     WHERE applicant_user_id = ? OR lower(official_email) = lower(?)
     ORDER BY created_at DESC`,
    [user.id, user.email],
  );

  const reqIds = requests.map((r) => r.id);
  const proposals = reqIds.length
    ? queryAll<{
        id: string;
        request_id: string;
        proposal_code: string;
        plan_slug: string;
        billing_cycle: string;
        deployment_type: string;
        selected_modules_json: string;
        base_amount: number;
        modules_amount: number;
        setup_fee: number;
        discount_amount: number;
        gst_rate: number;
        total_amount: number;
        valid_until: string;
        notes: string;
        customer_note: string;
        status: string;
      }>(db, `SELECT * FROM proposals WHERE request_id IN (${reqIds.map(() => "?").join(",")}) ORDER BY created_at DESC`, reqIds)
    : [];

  const agreements = reqIds.length
    ? queryAll<{
        id: string;
        proposal_id: string;
        request_id: string;
        agreement_code: string;
        terms_summary: string;
        accepted_by_name: string;
        accepted_at: string | null;
        status: string;
      }>(db, `SELECT * FROM agreements WHERE request_id IN (${reqIds.map(() => "?").join(",")}) ORDER BY created_at DESC`, reqIds)
    : [];

  const invoices = queryAll<{
    id: string;
    invoice_code: string;
    customer_name: string;
    subtotal: number;
    gst_amount: number;
    total_amount: number;
    status: string;
    payment_method: string;
    transaction_ref: string;
    paid_at: string | null;
    created_at: string;
  }>(db, `SELECT * FROM invoices WHERE customer_user_id = ? ORDER BY created_at DESC`, [user.id]);

  const instIds = requests.map((r) => r.provisioned_institution_id).filter(Boolean) as string[];
  const provisionedInst = instIds[0]
    ? queryOne<{
        id: string;
        slug: string;
        name: string;
        academic_mode: string;
        deployment_type: string;
        custom_domain: string;
        status: string;
      }>(db, `SELECT id, slug, name, academic_mode, deployment_type, custom_domain, status FROM institutions WHERE id = ?`, [instIds[0]])
    : null;

  const license = provisionedInst
    ? queryOne<{
        license_key: string;
        deployment_type: string;
        enabled_modules_json: string;
        student_limit: number;
        expires_at: string;
        status: string;
      }>(db, `SELECT * FROM licenses WHERE institution_id = ? ORDER BY issued_at DESC LIMIT 1`, [provisionedInst.id])
    : null;

  const downloadTokens = provisionedInst
    ? queryAll<{
        token: string;
        release_version: string;
        expires_at: string;
        used_count: number;
        max_uses: number;
      }>(db, `SELECT token, release_version, expires_at, used_count, max_uses FROM download_tokens WHERE institution_id = ? ORDER BY created_at DESC`, [provisionedInst.id])
    : [];

  const onboardingSteps = provisionedInst
    ? queryAll<{ id: string; title: string; completed: number; notes: string }>(
        db,
        `SELECT id, title, completed, notes FROM onboarding_checklists WHERE institution_id = ? ORDER BY sort_order ASC`,
        [provisionedInst.id],
      )
    : [];

  const tickets = queryAll<{
    id: string;
    ticket_code: string;
    category: string;
    priority: string;
    subject: string;
    description: string;
    status: string;
    assigned_to: string;
    messages_json: string;
    created_at: string;
  }>(db, `SELECT * FROM support_tickets WHERE user_id = ? OR lower(requester_email) = lower(?) ORDER BY created_at DESC`, [user.id, user.email]);

  const roadmap = queryAll<{
    id: string;
    title: string;
    category: string;
    description: string;
    status: string;
    votes_count: number;
  }>(db, `SELECT * FROM roadmap_items ORDER BY votes_count DESC`);

  return {
    user,
    requests,
    proposals,
    agreements,
    invoices,
    provisionedInst,
    license,
    downloadTokens,
    onboardingSteps,
    tickets,
    roadmap,
  };
}
