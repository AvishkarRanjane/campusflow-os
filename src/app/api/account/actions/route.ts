import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getCustomerSession } from "@/lib/auth-helpers";
import { verifyAndConsumeDownloadToken } from "@/lib/licensing";
import { logAudit } from "@/lib/security/audit";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("LINK_REQUEST"),
    requestCode: z.string().min(4),
  }),
  z.object({
    action: z.literal("REPLY_INFO"),
    requestId: z.string().min(2),
    reply: z.string().min(2).max(1500),
  }),
  z.object({
    action: z.literal("DECIDE_PROPOSAL"),
    proposalId: z.string().min(2),
    decision: z.enum(["APPROVED", "REVISION_REQUESTED"]),
    note: z.string().max(800).optional().default(""),
  }),
  z.object({
    action: z.literal("ACCEPT_AGREEMENT"),
    agreementId: z.string().min(2),
    signerName: z.string().min(2).max(120),
  }),
  z.object({
    action: z.literal("PAY_INVOICE"),
    invoiceId: z.string().min(2),
    paymentMethod: z.string().min(2).max(40),
  }),
  z.object({
    action: z.literal("CREATE_TICKET"),
    category: z.string().min(2),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
    subject: z.string().min(3).max(180),
    description: z.string().min(5).max(2000),
  }),
  z.object({
    action: z.literal("VOTE_ROADMAP"),
    roadmapItemId: z.string().min(2),
  }),
  z.object({
    action: z.literal("CONSUME_DOWNLOAD"),
    token: z.string().min(6),
  }),
]);

export async function POST(request: Request) {
  await ensureSeeded();
  const user = await getCustomerSession();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const db = getDb();
  const now = nowIso();
  const data = parsed.data;

  if (data.action === "LINK_REQUEST") {
    const req = queryOne<{ id: string; applicant_user_id: string | null }>(
      db,
      `SELECT id, applicant_user_id FROM institution_requests WHERE request_code = ?`,
      [data.requestCode.trim().toUpperCase()],
    );
    if (!req) {
      return NextResponse.json({ error: "Request ID not found." }, { status: 404 });
    }
    if (req.applicant_user_id && req.applicant_user_id !== user.id) {
      return NextResponse.json({ error: "Request is already bound to another customer account." }, { status: 403 });
    }
    execute(db, `UPDATE institution_requests SET applicant_user_id = ?, updated_at = ? WHERE id = ?`, [user.id, now, req.id]);
    return NextResponse.json({ ok: true });
  }

  if (data.action === "REPLY_INFO") {
    const req = queryOne<{ id: string; applicant_user_id: string | null; official_email: string }>(
      db,
      `SELECT id, applicant_user_id, official_email FROM institution_requests WHERE id = ?`,
      [data.requestId],
    );
    if (!req || (req.applicant_user_id !== user.id && req.official_email.toLowerCase() !== user.email.toLowerCase())) {
      return NextResponse.json({ error: "Forbidden request access." }, { status: 403 });
    }
    execute(
      db,
      `UPDATE institution_requests SET applicant_reply = ?, status = 'UNDER_EVALUATION', updated_at = ? WHERE id = ?`,
      [data.reply, now, req.id],
    );
    logAudit(db, {
      actorUserId: user.id,
      actorRole: "CUSTOMER",
      action: "CUSTOMER_REPLIED_INFO",
      targetType: "InstitutionRequest",
      targetId: req.id,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "DECIDE_PROPOSAL") {
    const prop = queryOne<{
      id: string;
      request_id: string;
      proposal_code: string;
      total_amount: number;
      gst_rate: number;
      applicant_user_id: string | null;
      official_email: string;
      institution_name: string;
    }>(
      db,
      `SELECT p.*, r.applicant_user_id, r.official_email, r.institution_name
       FROM proposals p JOIN institution_requests r ON r.id = p.request_id
       WHERE p.id = ?`,
      [data.proposalId],
    );
    if (!prop || (prop.applicant_user_id !== user.id && prop.official_email.toLowerCase() !== user.email.toLowerCase())) {
      return NextResponse.json({ error: "Proposal not accessible." }, { status: 403 });
    }

    execute(
      db,
      `UPDATE proposals SET status = ?, customer_note = ?, updated_at = ? WHERE id = ?`,
      [data.decision, data.note, now, prop.id],
    );

    if (data.decision === "APPROVED") {
      // Auto-create Software Agreement & Invoice if not already present
      const existingAgr = queryOne<{ id: string }>(db, `SELECT id FROM agreements WHERE proposal_id = ?`, [prop.id]);
      if (!existingAgr) {
        const agrCode = `CF-AGR-2026-${String(Math.floor(100 + Math.random() * 899))}`;
        execute(
          db,
          `INSERT INTO agreements (id, proposal_id, request_id, agreement_code, terms_summary, status, created_at)
           VALUES (?,?,?,?,?,'PENDING',?)`,
          [
            uid("agr"),
            prop.id,
            prop.request_id,
            agrCode,
            `CampusFlow Institutional License & Data Processing Agreement for ${prop.institution_name} (${prop.proposal_code}).`,
            now,
          ],
        );
      }
      const existingInv = queryOne<{ id: string }>(db, `SELECT id FROM invoices WHERE proposal_id = ?`, [prop.id]);
      if (!existingInv) {
        const subtotal = Math.round(prop.total_amount / (1 + prop.gst_rate / 100));
        const gst = prop.total_amount - subtotal;
        const invCode = `CF-INV-2026-${String(Math.floor(100 + Math.random() * 899))}`;
        execute(
          db,
          `INSERT INTO invoices (id, invoice_code, proposal_id, request_id, customer_user_id, customer_name, subtotal, gst_amount, total_amount, status, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,'PENDING',?)`,
          [uid("inv"), invCode, prop.id, prop.request_id, user.id, prop.institution_name, subtotal, gst, prop.total_amount, now],
        );
      }
    }

    logAudit(db, {
      actorUserId: user.id,
      actorRole: "CUSTOMER",
      action: `PROPOSAL_${data.decision}`,
      targetType: "Proposal",
      targetId: prop.proposal_code,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "ACCEPT_AGREEMENT") {
    const agr = queryOne<{ id: string; agreement_code: string; applicant_user_id: string | null; official_email: string }>(
      db,
      `SELECT a.id, a.agreement_code, r.applicant_user_id, r.official_email
       FROM agreements a JOIN institution_requests r ON r.id = a.request_id WHERE a.id = ?`,
      [data.agreementId],
    );
    if (!agr || (agr.applicant_user_id !== user.id && agr.official_email.toLowerCase() !== user.email.toLowerCase())) {
      return NextResponse.json({ error: "Agreement not accessible." }, { status: 403 });
    }
    execute(
      db,
      `UPDATE agreements SET status = 'ACCEPTED', accepted_by_name = ?, accepted_at = ? WHERE id = ?`,
      [data.signerName, now, agr.id],
    );
    return NextResponse.json({ ok: true });
  }

  if (data.action === "PAY_INVOICE") {
    const inv = queryOne<{ id: string; invoice_code: string; customer_user_id: string | null }>(
      db,
      `SELECT id, invoice_code, customer_user_id FROM invoices WHERE id = ?`,
      [data.invoiceId],
    );
    if (!inv || inv.customer_user_id !== user.id) {
      return NextResponse.json({ error: "Invoice not accessible." }, { status: 403 });
    }
    const txRef = `CFPAY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    execute(
      db,
      `UPDATE invoices SET status = 'PAID', payment_method = ?, transaction_ref = ?, paid_at = ? WHERE id = ?`,
      [data.paymentMethod, txRef, now, inv.id],
    );
    logAudit(db, {
      actorUserId: user.id,
      actorRole: "CUSTOMER",
      action: "INVOICE_PAID",
      targetType: "Invoice",
      targetId: inv.invoice_code,
      details: { txRef, method: data.paymentMethod },
    });
    return NextResponse.json({ ok: true, transactionRef: txRef });
  }

  if (data.action === "CREATE_TICKET") {
    const code = `CF-TKT-2026-${String(Math.floor(200 + Math.random() * 799))}`;
    execute(
      db,
      `INSERT INTO support_tickets (id, ticket_code, user_id, requester_email, category, priority, subject, description, status, assigned_to, messages_json, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,'NEW','Seller Support Desk',?,?,?)`,
      [
        uid("tkt"),
        code,
        user.id,
        user.email,
        data.category,
        data.priority,
        data.subject,
        data.description,
        JSON.stringify([{ author: user.email, body: data.description, at: now }]),
        now,
        now,
      ],
    );
    return NextResponse.json({ ok: true, ticketCode: code }, { status: 201 });
  }

  if (data.action === "VOTE_ROADMAP") {
    const existing = queryOne<{ id: string }>(
      db,
      `SELECT id FROM roadmap_votes WHERE roadmap_item_id = ? AND user_id = ?`,
      [data.roadmapItemId, user.id],
    );
    if (existing) {
      return NextResponse.json({ ok: true, alreadyVoted: true });
    }
    execute(
      db,
      `INSERT INTO roadmap_votes (id, roadmap_item_id, user_id, created_at) VALUES (?,?,?,?)`,
      [uid("rmv"), data.roadmapItemId, user.id, now],
    );
    execute(db, `UPDATE roadmap_items SET votes_count = votes_count + 1 WHERE id = ?`, [data.roadmapItemId]);
    return NextResponse.json({ ok: true });
  }

  if (data.action === "CONSUME_DOWNLOAD") {
    const res = verifyAndConsumeDownloadToken(db, data.token);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      manifest: {
        package: `campusflow-os-${res.releaseVersion}-installer.tar.gz`,
        licenseKey: res.licenseKey,
        institutionId: res.institutionId,
        remainingUses: res.remainingUses,
        dockerComposeCommand: "docker compose up -d && npm run db:seed",
      },
    });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
