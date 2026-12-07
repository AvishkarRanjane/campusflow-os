"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

const MODULE_OPTIONS = [
  { id: "student", label: "Student & Parent Portal" },
  { id: "academics", label: "Academics, Syllabus & Homework" },
  { id: "attendance", label: "Attendance + RFID / Face" },
  { id: "exams", label: "Examinations & Report Cards" },
  { id: "fees", label: "Fees, Receipts & Ledger" },
  { id: "hr", label: "HR, Payroll & Self-Service" },
  { id: "transport", label: "Transport Fleet & GPS" },
  { id: "library", label: "Library & Lab Inventory" },
  { id: "documents", label: "Certificate & Document Desk" },
  { id: "automation", label: "Central Automation Engine" },
];

export function RequestDemoForm({
  initialPlan = "professional",
  initialDeployment = "CLOUD",
}: {
  initialPlan?: string;
  initialDeployment?: string;
}) {
  const [institutionName, setInstitutionName] = useState("");
  const [institutionType, setInstitutionType] = useState("SCHOOL");
  const [contactPerson, setContactPerson] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [studentRange, setStudentRange] = useState("500 - 1,500");
  const [staffRange, setStaffRange] = useState("60 - 120");
  const [currentSystem, setCurrentSystem] = useState("Excel / Spreadsheets");
  const [requiredModules, setRequiredModules] = useState<string[]>([
    "student",
    "academics",
    "attendance",
    "fees",
    "exams",
  ]);
  const [deploymentPreference, setDeploymentPreference] = useState(
    initialDeployment === "SELF_HOSTED" ? "SELF_HOSTED" : "CLOUD",
  );
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const toggleModule = (id: string) => {
    setRequiredModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (requiredModules.length === 0) {
      setError("Select at least one required module.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/commercial/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName,
          institutionType,
          contactPerson,
          officialEmail,
          contactNumber,
          city,
          state,
          studentRange,
          staffRange,
          currentSystem,
          requiredModules,
          deploymentPreference,
          additionalRequirements,
          preferredPlan: initialPlan,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit request.");
        return;
      }
      setSubmittedCode(json.requestCode);
    } catch {
      setError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedCode) {
    return (
      <PanelCard className="space-y-4 p-8">
        <div className="flex items-center gap-3 text-[#15803D]">
          <CheckCircle2 className="h-7 w-7" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider">Request Logged</div>
            <h2 className="text-2xl font-semibold text-[var(--foreground)]">
              Request ID: <span className="font-mono">{submittedCode}</span>
            </h2>
          </div>
        </div>
        <p className="text-sm text-[var(--muted-foreground)]">
          Your institutional application has entered the CampusFlow Seller Evaluation Queue. You can track approval status, reply to information requests, review quotations, and follow deployment live in the Customer Account Portal.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={`/account/register?requestCode=${encodeURIComponent(submittedCode)}&email=${encodeURIComponent(officialEmail)}`}
            className="rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            Create Customer Tracking Account →
          </Link>
          <Link
            href="/account/login"
            className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--muted)]"
          >
            Already Registered? Sign In
          </Link>
        </div>
      </PanelCard>
    );
  }

  return (
    <PanelCard className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <InlineCallout tone="danger" title="Submission Error" message={error} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Institution Name *</label>
            <input
              required
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              placeholder="e.g., St. Xavier High School"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Institution Type *</label>
            <select
              value={institutionType}
              onChange={(e) => setInstitutionType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            >
              <option value="SCHOOL">School (K-12)</option>
              <option value="JUNIOR_COLLEGE">Junior College</option>
              <option value="DEGREE_COLLEGE">Degree College</option>
              <option value="ENGINEERING_COLLEGE">Engineering College</option>
              <option value="COACHING_OTHER">Other / Training Institute</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Contact Person *</label>
            <input
              required
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Principal / Director / Admin Name"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Official Email *</label>
            <input
              required
              type="email"
              value={officialEmail}
              onChange={(e) => setOfficialEmail(e.target.value)}
              placeholder="principal@institution.edu.in"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Contact Number *</label>
            <input
              required
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="+91 98220 00000"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--foreground)]">City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pune"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--foreground)]">State *</label>
              <input
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Maharashtra"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Number of Students</label>
            <select
              value={studentRange}
              onChange={(e) => setStudentRange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            >
              <option>Under 500</option>
              <option>500 - 1,500</option>
              <option>1,500 - 3,000</option>
              <option>3,000+</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Number of Staff</label>
            <select
              value={staffRange}
              onChange={(e) => setStaffRange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            >
              <option>Under 60</option>
              <option>60 - 120</option>
              <option>120 - 250</option>
              <option>250+</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Current Management System</label>
            <select
              value={currentSystem}
              onChange={(e) => setCurrentSystem(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            >
              <option>Excel / Spreadsheets</option>
              <option>Existing ERP</option>
              <option>Manual Registers</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--foreground)]">Deployment Preference</label>
            <select
              value={deploymentPreference}
              onChange={(e) => setDeploymentPreference(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            >
              <option value="CLOUD">Cloud Hosted (Recommended)</option>
              <option value="SELF_HOSTED">Self-Hosted Installation</option>
              <option value="HYBRID">Hybrid Deployment</option>
              <option value="NEED_GUIDANCE">Need Guidance</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--foreground)]">Required Modules *</label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {MODULE_OPTIONS.map((mod) => {
              const checked = requiredModules.includes(mod.id);
              return (
                <label
                  key={mod.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                    checked ? "border-[var(--primary)] bg-[#0F4C5C]/5" : "border-[var(--border)] bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModule(mod.id)}
                    className="accent-[var(--primary)]"
                  />
                  <span>{mod.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--foreground)]">Additional Requirements</label>
          <textarea
            rows={3}
            value={additionalRequirements}
            onChange={(e) => setAdditionalRequirements(e.target.value)}
            placeholder="Mention Excel migration volume, RFID/WhatsApp integrations, or multi-campus needs..."
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-base sm:text-sm"
          />
        </div>

        <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Institutional Request
        </Button>
      </form>
    </PanelCard>
  );
}
