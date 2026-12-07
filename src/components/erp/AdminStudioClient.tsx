"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Database,
  Layers,
  Loader2,
  Palette,
  Settings2,
  Sparkles,
  Users,
} from "lucide-react";
import { Button, InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { STARTER_TEMPLATES } from "@/lib/academic-mode";

export interface AdminStudioProps {
  initialTab?: "wizard" | "identity" | "hierarchy" | "policies" | "modules" | "users" | "csv";
  institution: {
    id: string;
    slug: string;
    name: string;
    short_code: string;
    academic_mode: "SCHOOL" | "COLLEGE";
    logo_text: string;
    primary_color: string;
    accent_color: string;
    custom_domain: string;
    contact_email: string;
    contact_phone: string;
    setup_completed: number;
  };
  config: Record<string, unknown>;
  enabledModules: string[];
  units: Array<{ id: string; name: string; kind: string; department_name: string }>;
  sections: Array<{ id: string; academic_unit_id: string; name: string; semester_label: string }>;
  subjects: Array<{ id: string; academic_unit_id: string; code: string; name: string; max_marks: number; pass_marks: number; credits: number }>;
  feeStructures: Array<{ id: string; title: string; category: string; amount: number; installment_label: string }>;
  memberships: Array<{ id: string; name: string; email: string; portal_role: string; office_workspace: string; department_name: string; designation: string }>;
  customRoles: Array<{ id: string; name: string; description: string; permissions_json: string }>;
}

const ALL_MODULES = [
  { id: "student", label: "Student & Parent Hub" },
  { id: "academics", label: "Academics & Syllabus" },
  { id: "attendance", label: "Attendance & Hardware" },
  { id: "exams", label: "Examinations & Results" },
  { id: "fees", label: "Fees & Finance Ledger" },
  { id: "hr", label: "HR, Payroll & Self-Service" },
  { id: "transport", label: "Transport Fleet & GPS" },
  { id: "library", label: "Library & Barcode" },
  { id: "inventory", label: "Lab & Asset Inventory" },
  { id: "documents", label: "Certificates & Vault" },
  { id: "automation", label: "Central Automation Engine" },
  { id: "ai_analytics", label: "Executive & AI Analytics" },
];

async function postAdmin(payload: Record<string, unknown>) {
  const res = await fetch("/api/erp/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Failed to update Admin Studio");
  return json;
}

export function AdminStudioClient(props: AdminStudioProps) {
  const router = useRouter();
  const [tab, setTab] = useState(props.initialTab || "wizard");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Identity state
  const [instName, setInstName] = useState(props.institution.name);
  const [shortCode, setShortCode] = useState(props.institution.short_code);
  const [logoText, setLogoText] = useState(props.institution.logo_text);
  const [primaryColor, setPrimaryColor] = useState(props.institution.primary_color);
  const [accentColor, setAccentColor] = useState(props.institution.accent_color);
  const [tagline, setTagline] = useState(String(props.config.tagline || ""));
  const [customDomain, setCustomDomain] = useState(props.institution.custom_domain);
  const [contactEmail, setContactEmail] = useState(props.institution.contact_email);
  const [contactPhone, setContactPhone] = useState(props.institution.contact_phone);
  const [micrositeEnabled, setMicrositeEnabled] = useState(props.config.micrositeEnabled !== false);

  // Hierarchy builders
  const [unitName, setUnitName] = useState("");
  const [unitDept, setUnitDept] = useState("General");
  const [secUnitId, setSecUnitId] = useState(props.units[0]?.id || "");
  const [secName, setSecName] = useState("");
  const [semLabel, setSemLabel] = useState("");
  const [subUnitId, setSubUnitId] = useState(props.units[0]?.id || "");
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");

  // Policies & Templates
  const [attendanceThreshold, setAttendanceThreshold] = useState(Number(props.config.attendanceThreshold ?? 75));
  const [correctionWindowHours, setCorrectionWindowHours] = useState(Number(props.config.correctionWindowHours ?? 48));
  const [allowTeacherPublish, setAllowTeacherPublish] = useState(Boolean(props.config.allowTeacherPublishResults));
  const [lateFeePerDay, setLateFeePerDay] = useState(Number(props.config.lateFeePerDay ?? 25));
  const [receiptPrefix, setReceiptPrefix] = useState(String(props.config.receiptPrefix ?? "CF-RCPT"));
  const [certificatePrefix, setCertificatePrefix] = useState(String(props.config.certificatePrefix ?? "CF-CERT"));
  const [rfidEnabled, setRfidEnabled] = useState(Boolean(props.config.rfidEnabled));
  const [faceEnabled, setFaceEnabled] = useState(Boolean(props.config.faceRecognitionEnabled));
  const certMap = (props.config.certificateTemplates || {}) as Record<string, string>;
  const [bonafideTpl, setBonafideTpl] = useState(
    certMap.BONAFIDE || "This is to certify that {{studentName}} ({{admissionNo}}) is enrolled in {{unitName}}.",
  );
  const [transferTpl, setTransferTpl] = useState(
    certMap.TRANSFER || "Transfer Certificate issued to {{studentName}} ({{admissionNo}}).",
  );

  // Modules & Fee Heads
  const [modules, setModules] = useState<string[]>(props.enabledModules);
  const [feeTitle, setFeeTitle] = useState("");
  const [feeCategory, setFeeCategory] = useState("TUITION");
  const [feeAmount, setFeeAmount] = useState(12000);
  const [feeLabel, setFeeLabel] = useState("Term 1");

  // Staff & Custom Roles
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState("TEACHER");
  const [staffWorkspace, setStaffWorkspace] = useState("NONE");
  const [staffDept, setStaffDept] = useState("Academics");
  const [customRoleName, setCustomRoleName] = useState("");
  const [customRoleDesc, setCustomRoleDesc] = useState("");

  // CSV Bulk Import
  const [csvText, setCsvText] = useState(
    "admissionNo,fullName,email,rollNo\nGW-2026-201,Anika Sharma,anika.s@example.edu.in,201\nGW-2026-202,Reyansh Patel,reyansh.p@example.edu.in,202",
  );
  const [csvPreview, setCsvPreview] = useState<Array<{ admissionNo: string; fullName: string; email: string; valid: boolean; note: string }>>([]);

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await fn();
      setStatusMsg(successMessage);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">No-Code Setup Wizard &amp; &ldquo;Edit Everything&rdquo; Studio</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Customize identity, School/College Mode, standards/courses, subjects, grading, fees, certificates, modules, and roles right here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone={props.institution.setup_completed === 1 ? "success" : "warning"}>
            {props.institution.setup_completed === 1 ? "Setup Completed" : "Setup In Progress"}
          </StatusBadge>
          <StatusBadge tone="primary">{props.institution.academic_mode} MODE</StatusBadge>
        </div>
      </div>

      {statusMsg && <InlineCallout tone="success" title="Saved Live" message={statusMsg} />}
      {errorMsg && <InlineCallout tone="danger" title="Configuration Error" message={errorMsg} />}

      {/* Studio Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] pb-3">
        {[
          { id: "wizard", label: "5-Min Setup Wizard", icon: Sparkles },
          { id: "identity", label: "Branding & Mode", icon: Palette },
          { id: "hierarchy", label: "Standards / Courses & Subjects", icon: Layers },
          { id: "policies", label: "Rules, Grading & Certs", icon: Settings2 },
          { id: "modules", label: "Modules & Fee Heads", icon: Database },
          { id: "users", label: "Staff, Workspaces & Roles", icon: Users },
          { id: "csv", label: "CSV Bulk Import", icon: CheckCircle2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--muted)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: 5-Minute Guided Setup Wizard */}
      {tab === "wizard" && (
        <div className="space-y-6">
          <PanelCard className="space-y-4 p-6">
            <h3 className="text-base font-semibold">Step 1: Choose a 1-Click Academic Starter Template</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Populate Standards or Courses, Divisions or Semesters, Subjects, and Fee Heads in one click, then fine-tune anything in the tabs above.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              {STARTER_TEMPLATES.map((tpl) => (
                <div key={tpl.key} className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <div>
                    <StatusBadge tone={tpl.academicMode === "SCHOOL" ? "primary" : "accent"}>{tpl.academicMode} MODE</StatusBadge>
                    <h4 className="mt-2 font-semibold">{tpl.name}</h4>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">{tpl.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-4"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => postAdmin({ action: "APPLY_STARTER_TEMPLATE", templateKey: tpl.key }),
                        `Applied ${tpl.name} starter structure.`,
                      )
                    }
                  >
                    Apply Template
                  </Button>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h3 className="text-base font-semibold">Step 2: Verify &amp; Launch Campus Portals</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Current setup: {props.units.length} academic units • {props.subjects.length} subjects • {props.feeStructures.length} fee heads • {props.memberships.length} active staff/student accounts.
              </p>
            </div>
            <Button
              variant="accent"
              disabled={busy}
              onClick={() =>
                void runAction(
                  () => postAdmin({ action: "COMPLETE_SETUP" }),
                  "Institutional setup marked complete and synced to Onboarding Checklist!",
                )
              }
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Mark Institutional Setup Complete
            </Button>
          </PanelCard>
        </div>
      )}

      {/* Tab 2: Branding & School/College Mode */}
      {tab === "identity" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className="space-y-4 lg:col-span-8">
            <h3 className="text-base font-semibold">White-Label Identity &amp; Portal Theme</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium">Institution Name</label>
                <input value={instName} onChange={(e) => setInstName(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium">Short Code</label>
                  <input value={shortCode} onChange={(e) => setShortCode(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-medium">Logo Monogram</label>
                  <input value={logoText} onChange={(e) => setLogoText(e.target.value)} maxLength={4} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm uppercase" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium">Primary Brand Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-9 w-12 rounded border border-[var(--border)]" />
                  <input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium">Accent CTA Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-12 rounded border border-[var(--border)]" />
                  <input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-xs" />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium">Campus Tagline</label>
                <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium">Custom Domain</label>
                <input value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium">Official Contact Email</label>
                <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium">Official Phone</label>
                <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium">
                <input type="checkbox" checked={micrositeEnabled} onChange={(e) => setMicrositeEnabled(e.target.checked)} className="accent-[var(--primary)]" />
                Publish Public Microsite (/external/{props.institution.slug})
              </label>
            </div>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() =>
                void runAction(
                  () =>
                    postAdmin({
                      action: "SAVE_IDENTITY",
                      name: instName,
                      shortCode,
                      logoText,
                      primaryColor,
                      accentColor,
                      tagline,
                      customDomain,
                      contactEmail,
                      contactPhone,
                      micrositeEnabled,
                    }),
                  "Institution branding & domain saved live across all 8 portals.",
                )
              }
            >
              Save Identity &amp; Branding
            </Button>
          </PanelCard>

          <PanelCard className="space-y-4 lg:col-span-4">
            <h3 className="text-base font-semibold">Switch Academic Mode</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Changes terminology, promotion logic, report cards vs CGPA grade cards, and timetable structure across every portal immediately.
            </p>
            <div className="space-y-2">
              {(["SCHOOL", "COLLEGE"] as const).map((m) => (
                <Button
                  key={m}
                  variant={props.institution.academic_mode === m ? "primary" : "outline"}
                  className="w-full justify-between"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      () => postAdmin({ action: "SWITCH_ACADEMIC_MODE", academicMode: m }),
                      `Switched institution to ${m} Mode.`,
                    )
                  }
                >
                  <span>{m === "SCHOOL" ? "School Mode (Standards & Divisions)" : "College Mode (Courses & Semesters)"}</span>
                  {props.institution.academic_mode === m && <CheckCircle2 className="h-4 w-4" />}
                </Button>
              ))}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 3: Hierarchy & Subjects */}
      {tab === "hierarchy" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">
              1. {props.institution.academic_mode === "SCHOOL" ? "Standards" : "Courses / Programs"}
            </h3>
            <div className="space-y-2">
              <input value={unitName} onChange={(e) => setUnitName(e.target.value)} placeholder={props.institution.academic_mode === "SCHOOL" ? "e.g. Standard 11" : "e.g. B.Tech AI & DS"} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
              <input value={unitDept} onChange={(e) => setUnitDept(e.target.value)} placeholder="Department" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
              <Button
                size="sm"
                variant="primary"
                disabled={busy || !unitName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    await postAdmin({ action: "ADD_UNIT", name: unitName, departmentName: unitDept });
                    setUnitName("");
                  }, "Added academic unit.")
                }
              >
                + Add Unit
              </Button>
            </div>
            <div className="divide-y divide-[var(--border)] pt-2 text-xs">
              {props.units.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-[var(--muted-foreground)]">{u.department_name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runAction(() => postAdmin({ action: "DELETE_UNIT", unitId: u.id }), "Removed empty unit.")}
                    className="text-[11px] text-[#B91C1C] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">
              2. {props.institution.academic_mode === "SCHOOL" ? "Divisions" : "Semesters & Batches"}
            </h3>
            <div className="space-y-2">
              <select value={secUnitId} onChange={(e) => setSecUnitId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs">
                {props.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <input value={secName} onChange={(e) => setSecName(e.target.value)} placeholder="e.g. Division C or Batch B3" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
              <input value={semLabel} onChange={(e) => setSemLabel(e.target.value)} placeholder="Semester label (optional)" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
              <Button
                size="sm"
                variant="primary"
                disabled={busy || !secName.trim() || !secUnitId}
                onClick={() =>
                  void runAction(async () => {
                    await postAdmin({ action: "ADD_SECTION", academicUnitId: secUnitId, name: secName, semesterLabel: semLabel });
                    setSecName("");
                  }, "Added division/batch.")
                }
              >
                + Add Section/Batch
              </Button>
            </div>
            <div className="divide-y divide-[var(--border)] pt-2 text-xs">
              {props.sections.map((s) => (
                <div key={s.id} className="py-2">
                  <span className="font-semibold">{s.name}</span>{" "}
                  {s.semester_label && <span className="text-[var(--muted-foreground)]">({s.semester_label})</span>}
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">3. Subjects &amp; Credits</h3>
            <div className="space-y-2">
              <select value={subUnitId} onChange={(e) => setSubUnitId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs">
                {props.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code (CS501)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
                <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject Name" className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
              </div>
              <Button
                size="sm"
                variant="primary"
                disabled={busy || !subCode.trim() || !subName.trim() || !subUnitId}
                onClick={() =>
                  void runAction(async () => {
                    await postAdmin({ action: "ADD_SUBJECT", academicUnitId: subUnitId, code: subCode, name: subName, maxMarks: 100, passMarks: 35, credits: 4 });
                    setSubCode("");
                    setSubName("");
                  }, "Added subject.")
                }
              >
                + Add Subject
              </Button>
            </div>
            <div className="divide-y divide-[var(--border)] pt-2 text-xs">
              {props.subjects.map((sub) => (
                <div key={sub.id} className="flex justify-between py-2">
                  <span><span className="font-mono font-semibold">{sub.code}</span> {sub.name}</span>
                  <span className="text-[var(--muted-foreground)]">{sub.max_marks}m</span>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 4: Rules, Grading & Certificate Templates */}
      {tab === "policies" && (
        <PanelCard className="space-y-4 p-6">
          <h3 className="text-base font-semibold">Institutional Policies, Hardware &amp; Certificate Templates</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium">Minimum Attendance Threshold (%)</label>
              <input type="number" value={attendanceThreshold} onChange={(e) => setAttendanceThreshold(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Teacher Correction Window (Hours)</label>
              <input type="number" value={correctionWindowHours} onChange={(e) => setCorrectionWindowHours(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Late Fee Per Day (₹)</label>
              <input type="number" value={lateFeePerDay} onChange={(e) => setLateFeePerDay(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Fee Receipt Prefix</label>
              <input value={receiptPrefix} onChange={(e) => setReceiptPrefix(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Certificate Number Prefix</label>
              <input value={certificatePrefix} onChange={(e) => setCertificatePrefix(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-sm" />
            </div>
            <div className="space-y-2 pt-2 text-xs">
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={allowTeacherPublish} onChange={(e) => setAllowTeacherPublish(e.target.checked)} />
                Allow Authorized Teachers to Publish Results
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={rfidEnabled} onChange={(e) => setRfidEnabled(e.target.checked)} />
                Enable RFID Gate Attendance Connector
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={faceEnabled} onChange={(e) => setFaceEnabled(e.target.checked)} />
                Enable Face Recognition Review Stream
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Bonafide Certificate Template</label>
              <textarea rows={3} value={bonafideTpl} onChange={(e) => setBonafideTpl(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium">Transfer Certificate Template</label>
              <textarea rows={3} value={transferTpl} onChange={(e) => setTransferTpl(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>
          </div>

          <Button
            variant="primary"
            disabled={busy}
            onClick={() =>
              void runAction(
                () =>
                  postAdmin({
                    action: "SAVE_POLICIES",
                    attendanceThreshold,
                    correctionWindowHours,
                    allowTeacherPublishResults: allowTeacherPublish,
                    lateFeePerDay,
                    receiptPrefix,
                    certificatePrefix,
                    rfidEnabled,
                    faceRecognitionEnabled: faceEnabled,
                    bonafideTemplate: bonafideTpl,
                    transferTemplate: transferTpl,
                  }),
                "Policies, hardware connectors & certificate templates updated.",
              )
            }
          >
            Save Policies &amp; Templates
          </Button>
        </PanelCard>
      )}

      {/* Tab 5: Portal Modules & Fee Heads */}
      {tab === "modules" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <PanelCard className="space-y-4">
            <h3 className="text-base font-semibold">Enable / Disable Campus Modules</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {ALL_MODULES.map((m) => {
                const on = modules.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                      on ? "border-[var(--primary)] bg-[#0F4C5C]/5" : "border-[var(--border)] bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setModules((prev) => (prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]))
                      }
                    />
                    <span>{m.label}</span>
                  </label>
                );
              })}
            </div>
            <Button
              variant="primary"
              disabled={busy || modules.length === 0}
              onClick={() =>
                void runAction(() => postAdmin({ action: "TOGGLE_MODULES", enabledModules: modules }), "Module entitlements updated.")
              }
            >
              Save Module Toggles
            </Button>
          </PanelCard>

          <PanelCard className="space-y-4">
            <h3 className="text-base font-semibold">Fee Structure Builder</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={feeTitle} onChange={(e) => setFeeTitle(e.target.value)} placeholder="Fee Head Title (e.g. Lab Fee)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <select value={feeCategory} onChange={(e) => setFeeCategory(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="TUITION">TUITION</option>
                <option value="LAB">LAB</option>
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="EXAM">EXAM</option>
                <option value="HOSTEL">HOSTEL</option>
              </select>
              <input type="number" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} placeholder="Amount ₹" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={feeLabel} onChange={(e) => setFeeLabel(e.target.value)} placeholder="Installment Label" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>
            <Button
              size="sm"
              variant="primary"
              disabled={busy || !feeTitle.trim()}
              onClick={() =>
                void runAction(async () => {
                  await postAdmin({
                    action: "ADD_FEE_HEAD",
                    title: feeTitle,
                    category: feeCategory,
                    amount: feeAmount,
                    dueDate: "2027-01-31",
                    installmentLabel: feeLabel,
                  });
                  setFeeTitle("");
                }, "Added new fee head.")
              }
            >
              + Add Fee Head
            </Button>
            <div className="divide-y divide-[var(--border)] text-xs">
              {props.feeStructures.map((fs) => (
                <div key={fs.id} className="flex justify-between py-2">
                  <span>{fs.title} ({fs.installment_label})</span>
                  <span className="font-semibold tabular-nums">₹{fs.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 6: Staff, Office Workspaces & Custom Roles */}
      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className="space-y-4 lg:col-span-6">
            <h3 className="text-base font-semibold">Add Staff / Portal User &amp; Assign Workspace</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Full Name" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="Email Address" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="TEACHER">TEACHER (Faculty Portal)</option>
                <option value="OFFICE">OFFICE (Clerical Workspace)</option>
                <option value="HOD">HOD (Leadership Portal)</option>
                <option value="SUPERVISOR">SUPERVISOR (Leadership Portal)</option>
                <option value="PRINCIPAL">PRINCIPAL (Leadership Portal)</option>
                <option value="MANAGEMENT">MANAGEMENT (Trustee Portal)</option>
                <option value="HR_MANAGER">HR_MANAGER (HR Portal)</option>
                <option value="INSTITUTION_ADMIN">INSTITUTION_ADMIN</option>
              </select>
              {staffRole === "OFFICE" ? (
                <select value={staffWorkspace} onChange={(e) => setStaffWorkspace(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                  <option value="ADMISSION_CLERK">Admission Clerk</option>
                  <option value="ACCOUNTANT">Accountant</option>
                  <option value="EXAM_CLERK">Examination Clerk</option>
                  <option value="REGISTRAR">Registrar</option>
                  <option value="SUPERINTENDENT">Office Superintendent</option>
                  <option value="TRANSPORT_MANAGER">Transport Manager</option>
                  <option value="LIBRARIAN">Librarian</option>
                  <option value="INVENTORY_OFFICER">Inventory Officer</option>
                </select>
              ) : (
                <input value={staffDept} onChange={(e) => setStaffDept(e.target.value)} placeholder="Department" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              )}
            </div>
            <Button
              size="sm"
              variant="primary"
              disabled={busy || !staffName.trim() || !staffEmail.trim()}
              onClick={() =>
                void runAction(async () => {
                  await postAdmin({
                    action: "ADD_STAFF_USER",
                    name: staffName,
                    email: staffEmail,
                    portalRole: staffRole,
                    officeWorkspace: staffRole === "OFFICE" ? staffWorkspace : "NONE",
                    departmentName: staffDept,
                    designation: staffRole,
                    canPublishResults: false,
                  });
                  setStaffName("");
                  setStaffEmail("");
                }, "Staff account & membership provisioned cleanly.")
              }
            >
              Provision User &amp; Membership
            </Button>

            <div className="max-h-60 divide-y divide-[var(--border)] overflow-y-auto text-xs">
              {props.memberships.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{m.name}</div>
                    <div className="text-[var(--muted-foreground)]">{m.email}</div>
                  </div>
                  <StatusBadge tone="primary">
                    {m.office_workspace !== "NONE" ? m.office_workspace : m.portal_role}
                  </StatusBadge>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard className="space-y-4 lg:col-span-6">
            <h3 className="text-base font-semibold">Custom RBAC Roles</h3>
            <div className="space-y-2">
              <input value={customRoleName} onChange={(e) => setCustomRoleName(e.target.value)} placeholder="Custom Role Name (e.g. Lab Coordinator)" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={customRoleDesc} onChange={(e) => setCustomRoleDesc(e.target.value)} placeholder="Scope description..." className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !customRoleName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    await postAdmin({
                      action: "UPSERT_CUSTOM_ROLE",
                      name: customRoleName,
                      description: customRoleDesc,
                      permissions: { attendance: "VIEW", inventory: "FULL" },
                    });
                    setCustomRoleName("");
                    setCustomRoleDesc("");
                  }, "Saved custom RBAC role.")
                }
              >
                + Save Custom Role
              </Button>
            </div>
            <div className="divide-y divide-[var(--border)] text-xs">
              {props.customRoles.length === 0 ? (
                <p className="py-3 text-[var(--muted-foreground)]">No custom roles created yet; institutional defaults apply.</p>
              ) : (
                props.customRoles.map((cr) => (
                  <div key={cr.id} className="py-2">
                    <div className="font-semibold">{cr.name}</div>
                    <div className="text-[var(--muted-foreground)]">{cr.description}</div>
                  </div>
                ))
              )}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 7: CSV Bulk Onboarding */}
      {tab === "csv" && (
        <PanelCard className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">CSV / Excel Bulk Student Onboarding</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Run a dry-run validation first, then commit valid rows directly into your active campus database.
              </p>
            </div>
            <StatusBadge tone="primary">Format: admissionNo,fullName,email,rollNo</StatusBadge>
          </div>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-white p-3 font-mono text-xs"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  const res = await postAdmin({ action: "IMPORT_CSV_STUDENTS", dryRun: true, csvText });
                  setCsvPreview(res.rows || []);
                }, "Dry-run validation complete.")
              }
            >
              Dry-Run Validate CSV
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  const res = await postAdmin({ action: "IMPORT_CSV_STUDENTS", dryRun: false, csvText });
                  setCsvPreview(res.rows || []);
                }, "Committed CSV students to institution roster!")
              }
            >
              Commit Valid Students
            </Button>
          </div>

          {csvPreview.length > 0 && (
            <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs">
              {csvPreview.map((r, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2">
                  <span><span className="font-mono">{r.admissionNo}</span> — {r.fullName} ({r.email})</span>
                  <StatusBadge tone={r.valid ? "success" : "danger"}>{r.note}</StatusBadge>
                </div>
              ))}
            </div>
          )}

          <InlineCallout
            tone="warning"
            title="Super Admin PII Boundary Active"
            message="System Admins configure infrastructure and import rosters, while sensitive student medical notes and masked Aadhaar IDs stay redacted unless the Principal grants a time-limited Scoped Support Grant."
          />
        </PanelCard>
      )}
    </div>
  );
}
