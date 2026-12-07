"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Database,
  GraduationCap,
  Layers,
  Loader2,
  Palette,
  Settings2,
  Smartphone,
  Users,
} from "lucide-react";
import { Button, InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { STARTER_TEMPLATES } from "@/lib/academic-mode";

export interface AdminStudioProps {
  initialTab?: string;
  institution: {
    id: string;
    slug: string;
    name: string;
    short_code: string;
    institution_type: string;
    academic_mode: string;
    logo_text: string;
    primary_color: string;
    accent_color: string;
    custom_domain: string;
    contact_email: string;
    contact_phone: string;
    city: string;
    state: string;
    address: string;
    website: string;
    principal_name: string;
    academic_year: string;
    logo_data_url: string;
    institution_code: string;
    setup_completed: number;
  };
  config: Record<string, unknown>;
  enabledModules: string[];
  units: Array<{ id: string; name: string; kind: string; department_name: string }>;
  sections: Array<{
    id: string;
    academic_unit_id: string;
    name: string;
    semester_label: string;
    class_lead_user_id: string | null;
  }>;
  subjects: Array<{
    id: string;
    academic_unit_id: string;
    code: string;
    name: string;
    max_marks: number;
    pass_marks: number;
    credits: number;
  }>;
  feeStructures: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    installment_label: string;
  }>;
  memberships: Array<{
    id: string;
    user_id: string;
    name: string;
    email: string;
    login_id: string;
    portal_role: string;
    office_workspace: string;
    department_name: string;
    designation: string;
    employee_code: string;
    mobile_number: string;
    can_publish_results: number;
    status: string;
  }>;
  teacherAssignments: Array<{
    id: string;
    teacher_user_id: string;
    teacher_name: string;
    section_batch_id: string;
    section_name: string;
    unit_name: string;
    subject_id: string;
    subject_code: string;
    subject_name: string;
  }>;
  students: Array<{
    id: string;
    user_id: string | null;
    admission_no: string;
    full_name: string;
    email: string;
    phone: string;
    roll_no: string;
    login_id: string;
    date_of_birth: string;
    gender: string;
    address: string;
    parent_name: string;
    parent_mobile: string;
    parent_email: string;
    unit_name: string;
    section_name: string;
    has_login: number;
    verified_guardians: number;
  }>;
  examinations: Array<{
    id: string;
    title: string;
    exam_type: string;
    exam_date: string;
    status: string;
  }>;
  customRoles: Array<{ id: string; name: string; description: string; permissions_json: string }>;
}

const ALL_MODULES = [
  { id: "student", label: "Student & Parent Hub" },
  { id: "academics", label: "Academics & Syllabus" },
  { id: "attendance", label: "Attendance (Manual / RFID / Face)" },
  { id: "exams", label: "Examinations & Report Cards" },
  { id: "fees", label: "Fees & Finance Ledger" },
  { id: "hr", label: "HR, Payroll & Self-Service" },
  { id: "transport", label: "Transport Fleet & GPS" },
  { id: "library", label: "Library Circulation" },
  { id: "inventory", label: "Labs & Asset Inventory" },
  { id: "documents", label: "Bonafide / Leaving Certificates" },
  { id: "automation", label: "Central Automation Engine" },
  { id: "ai_analytics", label: "Executive BI Analytics" },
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
  const [credentialCard, setCredentialCard] = useState<string>("");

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
  const [city, setCity] = useState(props.institution.city);
  const [stateName, setStateName] = useState(props.institution.state);
  const [address, setAddress] = useState(props.institution.address || "");
  const [website, setWebsite] = useState(props.institution.website || "");
  const [principalName, setPrincipalName] = useState(props.institution.principal_name || "");
  const [academicYear, setAcademicYear] = useState(props.institution.academic_year || "2026-27");
  const [logoDataUrl, setLogoDataUrl] = useState(props.institution.logo_data_url || "");
  const [micrositeEnabled, setMicrositeEnabled] = useState(props.config.micrositeEnabled !== false);

  // Hierarchy & Exam builders
  const [unitName, setUnitName] = useState("");
  const [unitDept, setUnitDept] = useState("General");
  const [secUnitId, setSecUnitId] = useState(props.units[0]?.id || "");
  const [secName, setSecName] = useState("");
  const [semLabel, setSemLabel] = useState("");
  const [subUnitId, setSubUnitId] = useState(props.units[0]?.id || "");
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState("INTERNAL");
  const [examDate, setExamDate] = useState("2027-02-15");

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

  // Modules & Fee Structure
  const [modules, setModules] = useState<string[]>(props.enabledModules);
  const [feeTitle, setFeeTitle] = useState("");
  const [feeCategory, setFeeCategory] = useState("TUITION");
  const [feeAmount, setFeeAmount] = useState(12500);
  const [feeLabel, setFeeLabel] = useState("Term 2");

  // Staff provisioning & Teacher assignments
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState("TEACHER");
  const [staffWorkspace, setStaffWorkspace] = useState("ADMISSION_CLERK");
  const [staffDept, setStaffDept] = useState("Academics");
  const [staffDesignation, setStaffDesignation] = useState("Teacher");
  const [staffEmpCode, setStaffEmpCode] = useState("");
  const [staffMobile, setStaffMobile] = useState("");
  const [editingStaffId, setEditingStaffId] = useState<string>("");
  const [editStaffName, setEditStaffName] = useState("");
  const [editStaffDept, setEditStaffDept] = useState("");
  const [editStaffDesignation, setEditStaffDesignation] = useState("");
  const [editStaffMobile, setEditStaffMobile] = useState("");

  const teachersList = props.memberships.filter(
    (m) => m.portal_role === "TEACHER" || m.portal_role === "HOD",
  );
  const [assignTeacherId, setAssignTeacherId] = useState(teachersList[0]?.user_id || "");
  const [assignSecId, setAssignSecId] = useState(props.sections[0]?.id || "");
  const [assignSubId, setAssignSubId] = useState(props.subjects[0]?.id || "");
  const [assignAsLead, setAssignAsLead] = useState(true);

  // Student + Verified Parent provisioning
  const [stuName, setStuName] = useState("");
  const [stuAdmNo, setStuAdmNo] = useState("");
  const [stuRollNo, setStuRollNo] = useState("");
  const [stuDob, setStuDob] = useState("");
  const [stuGender, setStuGender] = useState("Male");
  const [stuAddress, setStuAddress] = useState("");
  const [stuEmail, setStuEmail] = useState("");
  const [stuPhone, setStuPhone] = useState("");
  const [stuUnitId, setStuUnitId] = useState(props.units[0]?.id || "");
  const [stuSecId, setStuSecId] = useState(props.sections[0]?.id || "");
  const [stuPassword, setStuPassword] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentRel, setParentRel] = useState("Guardian");
  const [parentPassword, setParentPassword] = useState("");
  const [attachFees, setAttachFees] = useState(true);

  const [customRoleName, setCustomRoleName] = useState("");
  const [customRoleDesc, setCustomRoleDesc] = useState("");

  // Derived active dropdown IDs so newly created units/sections/subjects/teachers select immediately on clean tenants
  const activeSecUnitId = props.units.some((u) => u.id === secUnitId) ? secUnitId : (props.units[0]?.id || "");
  const activeSubUnitId = props.units.some((u) => u.id === subUnitId) ? subUnitId : (props.units[0]?.id || "");
  const activeAssignTeacherId = teachersList.some((t) => t.user_id === assignTeacherId)
    ? assignTeacherId
    : (teachersList[0]?.user_id || "");
  const activeAssignSecId = props.sections.some((s) => s.id === assignSecId)
    ? assignSecId
    : (props.sections[0]?.id || "");
  const activeAssignSubId = props.subjects.some((s) => s.id === assignSubId)
    ? assignSubId
    : (props.subjects[0]?.id || "");
  const activeStuUnitId = props.units.some((u) => u.id === stuUnitId) ? stuUnitId : (props.units[0]?.id || "");
  const activeStuSecId = props.sections.some((s) => s.id === stuSecId) ? stuSecId : (props.sections[0]?.id || "");

  // CSV Import
  const [csvText, setCsvText] = useState(
    "admissionNo,fullName,email,rollNo\nADM-2026-301,Tanvi Joshi,tanvi.joshi@school.edu.in,301\nADM-2026-302,Kunal Patil,kunal.patil@school.edu.in,302",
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

  const readinessItems = [
    { label: "Academic Units", count: props.units.length, ready: props.units.length > 0 },
    { label: "Divisions / Batches", count: props.sections.length, ready: props.sections.length > 0 },
    { label: "Subjects", count: props.subjects.length, ready: props.subjects.length > 0 },
    { label: "Employees & Teachers", count: props.memberships.filter((m) => m.portal_role !== "STUDENT" && m.portal_role !== "PARENT").length, ready: props.memberships.length > 1 },
    { label: "Class Assignments", count: props.teacherAssignments.length, ready: props.teacherAssignments.length > 0 },
    { label: "Students Enrolled", count: props.students.length, ready: props.students.length > 0 },
    { label: "Fee Structures", count: props.feeStructures.length, ready: props.feeStructures.length > 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold">No-Code Setup Wizard &amp; &ldquo;Edit Everything&rdquo; Studio</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Configure institution details, School/College schema, classes, teachers, office staff, students, and fees. Every change updates Desktop &amp; Mobile Apps live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/mobile"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <Smartphone className="h-3.5 w-3.5 text-[var(--primary)]" /> Preview Mobile App
          </Link>
          <StatusBadge tone={props.institution.setup_completed === 1 ? "success" : "warning"}>
            {props.institution.setup_completed === 1 ? "Setup Completed" : "Clean Setup In Progress"}
          </StatusBadge>
          <StatusBadge tone="primary">{props.institution.academic_mode} MODE</StatusBadge>
        </div>
      </div>

      {statusMsg && <InlineCallout tone="success" title="Saved & Synced Live" message={statusMsg} />}
      {errorMsg && <InlineCallout tone="danger" title="Configuration Error" message={errorMsg} />}
      {credentialCard && (
        <InlineCallout
          tone="info"
          title="Share Onboarding Credentials (Teachers / Clerks / Students / Parents sign in at /mobile or /app/login)"
          message={credentialCard}
        />
      )}

      {/* Studio Tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 border-b border-[var(--border)] pb-3">
        {[
          { id: "wizard", label: "5-Min Setup", icon: CheckCircle2 },
          { id: "identity", label: "School / College Details", icon: Palette },
          { id: "hierarchy", label: "Classes, Subjects & Exams", icon: Layers },
          { id: "students", label: "Students & Parents", icon: GraduationCap },
          { id: "users", label: "Staff, Teachers & Assignments", icon: Users },
          { id: "modules", label: "Modules & Fees", icon: Database },
          { id: "policies", label: "Rules & Certs", icon: Settings2 },
          { id: "csv", label: "CSV Bulk Import", icon: BookOpen },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">Live Campus Readiness &amp; App Sync Status</h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Teachers, Students, Parents, Office Staff, and Principals connect via Desktop (/app/login) or Mobile App (/mobile/login).
                </p>
              </div>
              <StatusBadge tone="primary">Tenant: {props.institution.slug}</StatusBadge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {readinessItems.map((it) => (
                <div key={it.label} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--muted-foreground)]">{it.label}</span>
                    <StatusBadge tone={it.ready ? "success" : "warning"}>{it.ready ? "Ready" : "Empty"}</StatusBadge>
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums">{it.count}</div>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard className="space-y-4 p-6">
            <h3 className="text-base font-semibold">Optional 1-Click Academic Starter Templates</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Starting from an empty clean software? Apply a School or College schema template below, or skip and create every class manually in &ldquo;Classes, Subjects &amp; Exams&rdquo;.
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
              <h3 className="text-base font-semibold">Mark Setup Complete &amp; Launch Mobile + Desktop Portals</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Syncs setup completion across Admin Overview and Onboarding Checklist.
              </p>
            </div>
            <Button
              variant="accent"
              disabled={busy}
              onClick={() =>
                void runAction(
                  () => postAdmin({ action: "COMPLETE_SETUP" }),
                  "Institutional setup marked complete and synced to Desktop & Mobile portals!",
                )
              }
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Mark Institutional Setup Complete
            </Button>
          </PanelCard>
        </div>
      )}

      {/* Tab 2: School / College Identity & Mode */}
      {tab === "identity" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className="space-y-4 lg:col-span-8">
            <h3 className="text-base font-semibold">Institution Details, Location &amp; White-Label Theme</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium">School / College Name</label>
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
                <label className="block text-xs font-medium">City</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Pune" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium">State</label>
                <input value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="e.g., Maharashtra" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium">Complete Address</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Campus street address & pin code" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium">Principal / Director Name</label>
                <input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} placeholder="Dr. Principal Name" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium">Academic Year &amp; Website</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="2026-27" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
                  <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                {logoDataUrl ? (
                  <Image unoptimized src={logoDataUrl} alt="Logo" width={40} height={40} className="h-10 w-10 rounded-lg border border-[var(--border)] bg-white object-cover" />
                ) : null}
                <label className="cursor-pointer rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--background)] px-3 py-2 text-xs font-medium hover:bg-white">
                  {logoDataUrl ? "Replace Institution Logo" : "Upload Institution Logo (PNG/JPG/SVG)"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 400 * 1024) {
                        setErrorMsg("Logo image must be under 400 KB.");
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") setLogoDataUrl(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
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
                      logoDataUrl,
                      primaryColor,
                      accentColor,
                      tagline,
                      customDomain,
                      contactEmail,
                      contactPhone,
                      city,
                      state: stateName,
                      address,
                      website,
                      principalName,
                      academicYear,
                      micrositeEnabled,
                    }),
                  "Institution details & branding saved live across Desktop and Mobile App.",
                )
              }
            >
              Save Identity &amp; Branding
            </Button>
          </PanelCard>

          <PanelCard className="space-y-4 lg:col-span-4">
            <h3 className="text-base font-semibold">Switch Academic Mode</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Changes terminology, promotion rules, report cards vs CGPA, and labels across Web, Desktop, and Mobile immediately.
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
                      `Switched institution to ${m} Mode (live in Mobile & Desktop).`,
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

      {/* Tab 3: Hierarchy, Subjects & Exams */}
      {tab === "hierarchy" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <PanelCard className="space-y-3">
              <h3 className="text-sm font-semibold">
                1. {props.institution.academic_mode === "SCHOOL" ? "Standards" : "Courses / Programs"}
              </h3>
              <div className="space-y-2">
                <input value={unitName} onChange={(e) => setUnitName(e.target.value)} placeholder={props.institution.academic_mode === "SCHOOL" ? "e.g. Standard 10" : "e.g. B.Tech CSE"} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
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
                {props.units.length === 0 ? (
                  <p className="py-2 text-[var(--muted-foreground)]">No Standards/Courses created yet.</p>
                ) : (
                  props.units.map((u) => (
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
                  ))
                )}
              </div>
            </PanelCard>

            <PanelCard className="space-y-3">
              <h3 className="text-sm font-semibold">
                2. {props.institution.academic_mode === "SCHOOL" ? "Divisions" : "Semesters & Batches"}
              </h3>
              <div className="space-y-2">
                <select value={activeSecUnitId} onChange={(e) => setSecUnitId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs">
                  {props.units.length === 0 ? <option value="">Create a Standard/Course first</option> : null}
                  {props.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <input value={secName} onChange={(e) => setSecName(e.target.value)} placeholder="e.g. Division A or Batch B1" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
                <input value={semLabel} onChange={(e) => setSemLabel(e.target.value)} placeholder="Semester label (optional)" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
                <Button
                  size="sm"
                  variant="primary"
                  disabled={busy || !secName.trim() || !activeSecUnitId}
                  onClick={() =>
                    void runAction(async () => {
                      await postAdmin({ action: "ADD_SECTION", academicUnitId: activeSecUnitId, name: secName, semesterLabel: semLabel });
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
                <select value={activeSubUnitId} onChange={(e) => setSubUnitId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs">
                  {props.units.length === 0 ? <option value="">Create a Standard/Course first</option> : null}
                  {props.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code (MATH10)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
                  <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject Name" className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={busy || !subCode.trim() || !subName.trim() || !activeSubUnitId}
                  onClick={() =>
                    void runAction(async () => {
                      await postAdmin({ action: "ADD_SUBJECT", academicUnitId: activeSubUnitId, code: subCode, name: subName, maxMarks: 100, passMarks: 35, credits: 4 });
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

          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">4. Schedule Examinations (Required for Teacher Marks &amp; Principal Lock)</h3>
            <div className="grid gap-2 sm:grid-cols-4">
              <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="e.g., Term 1 Assessment" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs sm:col-span-2" />
              <select value={examType} onChange={(e) => setExamType(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="INTERNAL">INTERNAL</option>
                <option value="TERM">TERM EXAM</option>
                <option value="SEMESTER">SEMESTER EXAM</option>
                <option value="PRACTICAL">PRACTICAL</option>
              </select>
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>
            <Button
              size="sm"
              variant="primary"
              disabled={busy || !examTitle.trim()}
              onClick={() =>
                void runAction(async () => {
                  await postAdmin({ action: "ADD_EXAMINATION", title: examTitle, examType, examDate });
                  setExamTitle("");
                }, "Scheduled examination cleanly.")
              }
            >
              + Create Examination
            </Button>
            <div className="divide-y divide-[var(--border)] text-xs">
              {props.examinations.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between py-2">
                  <span>{ex.title} ({ex.exam_type}) — {ex.exam_date}</span>
                  <StatusBadge tone={ex.status === "PUBLISHED" ? "success" : "primary"}>{ex.status}</StatusBadge>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 4: Students & Verified Parents */}
      {tab === "students" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className="space-y-4 lg:col-span-6">
            <h3 className="text-base font-semibold">Add Student &amp; Link Verified Guardian</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Enrolls student into a Standard/Course and Division/Batch, creates Mobile &amp; Web logins, attaches Fee Ledgers, and verifies Parent linkage automatically.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input value={stuName} onChange={(e) => setStuName(e.target.value)} placeholder="Student Full Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={stuAdmNo} onChange={(e) => setStuAdmNo(e.target.value)} placeholder="Admission No (optional auto)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={stuRollNo} onChange={(e) => setStuRollNo(e.target.value)} placeholder="Roll No * (101)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input type="email" value={stuEmail} onChange={(e) => setStuEmail(e.target.value)} placeholder="Student Email (optional auto)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <select value={activeStuUnitId} onChange={(e) => setStuUnitId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="">Select Standard / Course *</option>
                {props.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <select value={activeStuSecId} onChange={(e) => setStuSecId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="">Select Division / Batch *</option>
                {props.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input type="date" value={stuDob} onChange={(e) => setStuDob(e.target.value)} title="Date of Birth" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <select value={stuGender} onChange={(e) => setStuGender(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              <input value={stuPhone} onChange={(e) => setStuPhone(e.target.value)} placeholder="Student Mobile Number" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={stuAddress} onChange={(e) => setStuAddress(e.target.value)} placeholder="Home Address" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input type="password" value={stuPassword} onChange={(e) => setStuPassword(e.target.value)} placeholder="Password (empty = auto 12-char)" className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>

            <div className="border-t border-[var(--border)] pt-3 space-y-2.5">
              <div className="text-xs font-semibold">Verified Parent / Guardian Details (Generates Separate Parent 10-Digit ID)</div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="Parent / Guardian Name" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input value={parentMobile} onChange={(e) => setParentMobile(e.target.value)} placeholder="Parent Mobile Number" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} placeholder="Parent Email (optional auto)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input value={parentRel} onChange={(e) => setParentRel(e.target.value)} placeholder="Relationship (Mother/Father)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input type="password" value={parentPassword} onChange={(e) => setParentPassword(e.target.value)} placeholder="Parent Password (empty = auto 12-char)" className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={attachFees} onChange={(e) => setAttachFees(e.target.checked)} />
                Automatically assign active campus fee heads to student ledger
              </label>
            </div>

            <Button
              size="sm"
              variant="primary"
              disabled={busy || !stuName.trim() || !stuRollNo.trim() || !activeStuUnitId || !activeStuSecId}
              onClick={() =>
                void runAction(async () => {
                  const res = await postAdmin({
                    action: "ADD_STUDENT_WITH_PARENT",
                    fullName: stuName,
                    admissionNo: stuAdmNo.trim(),
                    rollNo: stuRollNo,
                    academicUnitId: activeStuUnitId,
                    sectionBatchId: activeStuSecId,
                    dateOfBirth: stuDob,
                    gender: stuGender,
                    address: stuAddress,
                    email: stuEmail.trim(),
                    phone: stuPhone,
                    studentPassword: stuPassword.trim() || undefined,
                    createStudentLogin: true,
                    parentName,
                    parentMobile,
                    parentEmail: parentEmail.trim(),
                    relationship: parentRel,
                    parentPassword: parentPassword.trim() || undefined,
                    createParentLogin: Boolean(parentEmail.trim() || parentName.trim() || parentMobile.trim()),
                    attachFees,
                  });
                  const parts = [
                    `Student 10-Digit Login ID: ${res.studentLoginId} (${res.studentEmail})${res.studentTempPassword ? ` | 12-Char Pass: ${res.studentTempPassword}` : ""}`,
                  ];
                  if (res.parentLoginId) {
                    parts.push(
                      `Parent 10-Digit Login ID: ${res.parentLoginId}${res.parentTempPassword ? ` | 12-Char Pass: ${res.parentTempPassword}` : ""}`,
                    );
                  }
                  setCredentialCard(parts.join("  •  "));
                  setStuName("");
                  setStuAdmNo("");
                  setStuRollNo("");
                  setStuDob("");
                  setStuAddress("");
                  setStuEmail("");
                  setStuPassword("");
                  setParentName("");
                  setParentMobile("");
                  setParentEmail("");
                  setParentPassword("");
                }, "Student & Verified Parent registered with 10-digit Login IDs & synced live!")
              }
            >
              Enroll Student &amp; Generate 10-Digit IDs
            </Button>
          </PanelCard>

          <PanelCard className="space-y-3 lg:col-span-6">
            <h3 className="text-base font-semibold">Enrolled Students ({props.students.length})</h3>
            <div className="max-h-[440px] divide-y divide-[var(--border)] overflow-y-auto text-xs">
              {props.students.length === 0 ? (
                <p className="py-3 text-[var(--muted-foreground)]">
                  No students added yet. Use the form on the left or CSV Bulk Import.
                </p>
              ) : (
                props.students.map((st) => (
                  <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="font-semibold">{st.full_name} ({st.admission_no})</div>
                      <div className="text-[var(--muted-foreground)]">
                        {st.unit_name} · {st.section_name} · Roll {st.roll_no} · Login ID:{" "}
                        <span className="font-mono font-semibold text-[var(--foreground)]">{st.login_id || "—"}</span>
                      </div>
                      {st.parent_name && (
                        <div className="text-[11px] text-[var(--muted-foreground)]">
                          Guardian: {st.parent_name} ({st.parent_mobile})
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge tone={st.has_login === 1 ? "success" : "neutral"}>
                        {st.has_login === 1 ? "Active ID" : "No Login"}
                      </StatusBadge>
                      {st.verified_guardians > 0 && <StatusBadge tone="primary">Verified Parent</StatusBadge>}
                      {st.user_id && (
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(async () => {
                              const r = await postAdmin({ action: "RESET_USER_PASSWORD", userId: st.user_id });
                              setCredentialCard(
                                `Password Reset -> Login ID: ${r.loginId} | Email: ${r.email} | New 12-Char Pass: ${r.tempPassword}`,
                              );
                            }, `Issued fresh 12-character temporary password for ${st.full_name}.`)
                          }
                          className="rounded border border-[var(--border)] px-2 py-1 text-[10px] font-semibold hover:bg-[var(--muted)]"
                        >
                          Reset Pass
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Tab 5: Employees, Teachers, Office Staff & Assignments */}
      {tab === "users" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <PanelCard className="space-y-4 lg:col-span-6">
              <h3 className="text-base font-semibold">Add &amp; Manage Teachers, Class Teachers, HODs, Accountants &amp; Staff</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Full Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="Email Address *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input value={staffEmpCode} onChange={(e) => setStaffEmpCode(e.target.value)} placeholder="Employee ID (e.g. EMP-101)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input value={staffMobile} onChange={(e) => setStaffMobile(e.target.value)} placeholder="Mobile Number" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                  <option value="TEACHER">TEACHER / Class Teacher</option>
                  <option value="OFFICE">OFFICE (Accountant / Librarian / Clerk)</option>
                  <option value="PRINCIPAL">PRINCIPAL (Full Leadership)</option>
                  <option value="HOD">HOD (Department Head)</option>
                  <option value="SUPERVISOR">SUPERVISOR</option>
                  <option value="MANAGEMENT">MANAGEMENT (Trustee)</option>
                  <option value="HR_MANAGER">HR_MANAGER</option>
                  <option value="INSTITUTION_ADMIN">INSTITUTION_ADMIN</option>
                </select>
                {staffRole === "OFFICE" ? (
                  <select value={staffWorkspace} onChange={(e) => setStaffWorkspace(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                    <option value="ADMISSION_CLERK">Admission Clerk</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="EXAM_CLERK">Examination Clerk</option>
                    <option value="REGISTRAR">Registrar (Certificates)</option>
                    <option value="SUPERINTENDENT">Office Superintendent</option>
                    <option value="TRANSPORT_MANAGER">Transport Manager</option>
                    <option value="LIBRARIAN">Librarian</option>
                    <option value="INVENTORY_OFFICER">Inventory Officer</option>
                  </select>
                ) : (
                  <input value={staffDept} onChange={(e) => setStaffDept(e.target.value)} placeholder="Department" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                )}
                <input value={staffDesignation} onChange={(e) => setStaffDesignation(e.target.value)} placeholder="Designation (e.g. Senior Teacher)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
                <input
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Initial Password (empty = auto 12-char)"
                  className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs"
                />
              </div>
              <Button
                size="sm"
                variant="primary"
                disabled={busy || !staffName.trim() || !staffEmail.trim()}
                onClick={() =>
                  void runAction(async () => {
                    const res = await postAdmin({
                      action: "ADD_STAFF_USER",
                      name: staffName,
                      email: staffEmail,
                      password: staffPassword.trim() || undefined,
                      portalRole: staffRole,
                      officeWorkspace: staffRole === "OFFICE" ? staffWorkspace : "NONE",
                      departmentName: staffDept,
                      designation: staffDesignation || staffRole,
                      employeeCode: staffEmpCode,
                      mobileNumber: staffMobile,
                      canPublishResults: false,
                    });
                    setCredentialCard(
                      `${res.portalRole} Account Created -> 10-Digit Login ID: ${res.loginId} | Email: ${res.email}${res.tempPassword ? ` | 12-Char Password: ${res.tempPassword}` : ""}`,
                    );
                    setStaffName("");
                    setStaffEmail("");
                    setStaffEmpCode("");
                    setStaffMobile("");
                    setStaffPassword("");
                  }, "Staff account & 10-digit Login ID created.")
                }
              >
                Provision Employee Account
              </Button>

              <div className="max-h-80 divide-y divide-[var(--border)] overflow-y-auto text-xs">
                {props.memberships.map((m) => (
                  <div key={m.id} className="space-y-2 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">
                          {m.name} {m.employee_code ? `(${m.employee_code})` : ""}
                        </div>
                        <div className="text-[var(--muted-foreground)]">
                          ID: <span className="font-mono font-semibold text-[var(--foreground)]">{m.login_id || "—"}</span> · {m.email}
                        </div>
                        <div className="text-[11px] text-[var(--muted-foreground)]">
                          {m.designation} • {m.department_name} {m.mobile_number ? `• ${m.mobile_number}` : ""}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone={m.status === "ACTIVE" ? "primary" : "danger"}>
                          {m.status === "ACTIVE"
                            ? m.office_workspace !== "NONE"
                              ? m.office_workspace
                              : m.portal_role
                            : "DEACTIVATED"}
                        </StatusBadge>
                        {m.portal_role !== "STUDENT" && m.portal_role !== "PARENT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaffId(editingStaffId === m.id ? "" : m.id);
                                setEditStaffName(m.name);
                                setEditStaffDept(m.department_name);
                                setEditStaffDesignation(m.designation);
                                setEditStaffMobile(m.mobile_number);
                              }}
                              className="rounded border border-[var(--border)] px-2 py-1 text-[10px] font-semibold hover:bg-[var(--muted)]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void runAction(
                                  () =>
                                    postAdmin({
                                      action: "SET_STAFF_STATUS",
                                      userId: m.user_id,
                                      status: m.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                                    }),
                                  m.status === "ACTIVE"
                                    ? `Deactivated ${m.name} — active sessions revoked immediately.`
                                    : `Reactivated ${m.name}.`,
                                )
                              }
                              className="rounded border border-[var(--border)] px-2 py-1 text-[10px] font-semibold hover:bg-[var(--muted)]"
                            >
                              {m.status === "ACTIVE" ? "Deactivate" : "Reactivate"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void runAction(async () => {
                                  const r = await postAdmin({ action: "RESET_USER_PASSWORD", userId: m.user_id });
                                  setCredentialCard(
                                    `Password Reset -> Login ID: ${r.loginId} | Email: ${r.email} | New 12-Char Pass: ${r.tempPassword}`,
                                  );
                                }, `Issued new 12-character temporary password for ${m.name}.`)
                              }
                              className="rounded border border-[var(--border)] px-2 py-1 text-[10px] font-semibold hover:bg-[var(--muted)]"
                            >
                              Reset Pass
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {editingStaffId === m.id && (
                      <div className="grid gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 sm:grid-cols-4">
                        <input value={editStaffName} onChange={(e) => setEditStaffName(e.target.value)} placeholder="Name" className="rounded border border-[var(--border)] bg-white px-2 py-1 text-xs" />
                        <input value={editStaffDept} onChange={(e) => setEditStaffDept(e.target.value)} placeholder="Department" className="rounded border border-[var(--border)] bg-white px-2 py-1 text-xs" />
                        <input value={editStaffDesignation} onChange={(e) => setEditStaffDesignation(e.target.value)} placeholder="Designation" className="rounded border border-[var(--border)] bg-white px-2 py-1 text-xs" />
                        <div className="flex gap-1.5">
                          <input value={editStaffMobile} onChange={(e) => setEditStaffMobile(e.target.value)} placeholder="Mobile" className="min-w-0 flex-1 rounded border border-[var(--border)] bg-white px-2 py-1 text-xs" />
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              void runAction(async () => {
                                await postAdmin({
                                  action: "UPDATE_STAFF_USER",
                                  membershipId: m.id,
                                  name: editStaffName,
                                  portalRole: m.portal_role,
                                  officeWorkspace: m.office_workspace,
                                  departmentName: editStaffDept,
                                  designation: editStaffDesignation,
                                  employeeCode: m.employee_code,
                                  mobileNumber: editStaffMobile,
                                  canPublishResults: m.can_publish_results === 1,
                                });
                                setEditingStaffId("");
                              }, `Updated details for ${editStaffName}.`)
                            }
                          >
                            Save
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </PanelCard>

            {/* Assign Teacher to Section & Subject */}
            <PanelCard className="space-y-4 lg:col-span-6">
              <h3 className="text-base font-semibold">Assign Teacher to Class / Subject (Connects Faculty &amp; Mobile App)</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Teachers only see classes and students assigned below in both Desktop Faculty Portal and the Mobile App.
              </p>
              <div className="space-y-2.5">
                <select value={activeAssignTeacherId} onChange={(e) => setAssignTeacherId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                  <option value="">Select Teacher / HOD</option>
                  {teachersList.map((t) => <option key={t.user_id} value={t.user_id}>{t.name} ({t.email})</option>)}
                </select>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select value={activeAssignSecId} onChange={(e) => setAssignSecId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                    <option value="">Select Division / Batch</option>
                    {props.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={activeAssignSubId} onChange={(e) => setAssignSubId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
                    <option value="">Select Subject</option>
                    {props.subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" checked={assignAsLead} onChange={(e) => setAssignAsLead(e.target.checked)} />
                  Set as Class Teacher / Batch Coordinator
                </label>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={busy || !activeAssignTeacherId || !activeAssignSecId || !activeAssignSubId}
                  onClick={() =>
                    void runAction(
                      () =>
                        postAdmin({
                          action: "ASSIGN_TEACHER",
                          teacherUserId: activeAssignTeacherId,
                          sectionBatchId: activeAssignSecId,
                          subjectId: activeAssignSubId,
                          setAsClassLead: assignAsLead,
                        }),
                      "Assigned Teacher to class & subject (live in Faculty Portal and Mobile App).",
                    )
                  }
                >
                  + Link Teacher Assignment
                </Button>
              </div>

              <div className="max-h-52 divide-y divide-[var(--border)] overflow-y-auto text-xs">
                {props.teacherAssignments.length === 0 ? (
                  <p className="py-2 text-[var(--muted-foreground)]">No teacher assignments yet.</p>
                ) : (
                  props.teacherAssignments.map((ta) => (
                    <div key={ta.id} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <span className="font-semibold">{ta.teacher_name}</span> → {ta.unit_name} ({ta.section_name}) · {ta.subject_code} {ta.subject_name}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(
                            () => postAdmin({ action: "REMOVE_TEACHER_ASSIGNMENT", assignmentId: ta.id }),
                            "Removed teacher assignment.",
                          )
                        }
                        className="text-[11px] text-[#B91C1C] hover:underline"
                      >
                        Unlink
                      </button>
                    </div>
                  ))
                )}
              </div>
            </PanelCard>
          </div>

          <PanelCard className="space-y-4">
            <h3 className="text-base font-semibold">Custom RBAC Roles</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={customRoleName} onChange={(e) => setCustomRoleName(e.target.value)} placeholder="Custom Role Name (e.g. Lab Coordinator)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
              <input value={customRoleDesc} onChange={(e) => setCustomRoleDesc(e.target.value)} placeholder="Scope description..." className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            </div>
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
            <div className="divide-y divide-[var(--border)] text-xs">
              {props.customRoles.length === 0 ? (
                <p className="py-2 text-[var(--muted-foreground)]">No custom roles created yet; institutional defaults apply.</p>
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

      {/* Tab 6: Portal Modules & Fee Heads */}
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
            <h3 className="text-base font-semibold">Fee Structure Builder &amp; Student Ledger Sync</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={feeTitle} onChange={(e) => setFeeTitle(e.target.value)} placeholder="Fee Head Title (e.g. Tuition Term 1)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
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
            <div className="flex flex-wrap gap-2">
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
              <Button
                size="sm"
                variant="outline"
                disabled={busy || props.feeStructures.length === 0 || props.students.length === 0}
                onClick={() =>
                  void runAction(async () => {
                    await postAdmin({ action: "SYNC_FEE_LEDGER" });
                  }, "Applied fee heads to all active student & parent ledgers!")
                }
              >
                Apply Fees to Active Students
              </Button>
            </div>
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

      {/* Tab 7: Policies, Hardware & Certificate Templates */}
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
                "Policies, hardware connectors & certificate templates updated live.",
              )
            }
          >
            Save Policies &amp; Templates
          </Button>
        </PanelCard>
      )}

      {/* Tab 8: CSV Bulk Onboarding */}
      {tab === "csv" && (
        <PanelCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">CSV / Excel Bulk Student Onboarding</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                Validates and enrolls students with active login memberships and fee ledgers automatically.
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
          <div className="flex flex-wrap gap-2">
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
                }, "Committed CSV students + accounts + fee ledgers!")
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
            message="System Admins configure campus structures and rosters, while sensitive student medical notes and masked Aadhaar IDs stay redacted unless the Principal grants a time-limited Scoped Support Grant."
          />
        </PanelCard>
      )}
    </div>
  );
}
