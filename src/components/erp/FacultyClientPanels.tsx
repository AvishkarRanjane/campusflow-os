"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { runErpOp } from "./PortalActionWidgets";

export function FacultyAttendanceBoard({
  students,
  sectionBatchId,
  subjectId,
}: {
  students: Array<{ id: string; roll_no: string; full_name: string; latestStatus?: string }>;
  sectionBatchId: string;
  subjectId: string;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"MANUAL" | "RFID" | "FACE">("MANUAL");
  const [date, setDate] = useState("2026-12-07");
  const [feedback, setFeedback] = useState("");
  const [err, setErr] = useState("");

  const mark = async (studentId: string, status: "PRESENT" | "ABSENT" | "LATE") => {
    setErr("");
    setFeedback("");
    try {
      await runErpOp({
        op: "MARK_ATTENDANCE",
        studentId,
        sectionBatchId,
        subjectId,
        attendanceDate: date,
        status,
        captureMethod: method,
      });
      setFeedback(
        status === "ABSENT"
          ? "Marked ABSENT and triggered deduplicated Absentee Alert to verified guardian."
          : `Saved ${status} (${method}) cleanly.`,
      );
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to mark");
    }
  };

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Attendance Marking (Manual / RFID / Face Review)</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Scoped strictly to assigned classes within the configured correction window.
          </p>
        </div>
        <div className="flex gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs" />
          <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs">
            <option value="MANUAL">Manual Roll Call</option>
            <option value="RFID">RFID Reader Sync</option>
            <option value="FACE">Face Recognition Review</option>
          </select>
        </div>
      </div>

      {feedback && <InlineCallout tone="success" title="Attendance Updated" message={feedback} />}
      {err && <InlineCallout tone="danger" title="Attendance Guard" message={err} />}

      <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] text-sm">
        {students.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
            <div>
              <span className="font-mono text-xs text-[var(--muted-foreground)] mr-2">{s.roll_no}</span>
              <span className="font-medium">{s.full_name}</span>
              {s.latestStatus && <StatusBadge className="ml-2">{s.latestStatus}</StatusBadge>}
            </div>
            <div className="flex gap-1.5">
              {(["PRESENT", "ABSENT", "LATE"] as const).map((st) => (
                <Button key={st} size="sm" variant="outline" onClick={() => void mark(s.id, st)}>
                  {st}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </PanelCard>
  );
}

export function FacultyMarksEntryForm({
  exams,
  students,
  subjects,
}: {
  exams: Array<{ id: string; title: string }>;
  students: Array<{ id: string; full_name: string }>;
  subjects: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [examinationId, setExaminationId] = useState(exams[0]?.id || "");
  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [internalMarks, setInternalMarks] = useState(18);
  const [practicalMarks, setPracticalMarks] = useState(18);
  const [theoryMarks, setTheoryMarks] = useState(52);
  const [msg, setMsg] = useState("");

  if (exams.length === 0 || students.length === 0 || subjects.length === 0) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runErpOp({
      op: "ENTER_MARKS",
      examinationId,
      studentId,
      subjectId,
      internalMarks,
      practicalMarks,
      theoryMarks,
    });
    setMsg(`Saved Total: ${res.total} (Grade ${res.grade}) — awaiting Principal publication lock.`);
    router.refresh();
  };

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-base font-semibold">Enter Internal, Practical &amp; Assessment Marks</h3>
      {msg && <InlineCallout tone="success" title="Marks Recorded" message={msg} />}
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-3">
        <select value={examinationId} onChange={(e) => setExaminationId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs">
          {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
        </select>
        <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs">
          {students.map((st) => <option key={st.id} value={st.id}>{st.full_name}</option>)}
        </select>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs">
          {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
        </select>
        <input type="number" value={internalMarks} onChange={(e) => setInternalMarks(Number(e.target.value))} placeholder="Internal" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <input type="number" value={practicalMarks} onChange={(e) => setPracticalMarks(Number(e.target.value))} placeholder="Practical" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <input type="number" value={theoryMarks} onChange={(e) => setTheoryMarks(Number(e.target.value))} placeholder="Theory" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <Button type="submit" size="sm" variant="primary">Save Marks</Button>
      </form>
    </PanelCard>
  );
}

export function FacultyHomeworkForm({
  sectionBatchId,
  subjectId,
}: {
  sectionBatchId: string;
  subjectId: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-15");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runErpOp({ op: "CREATE_HOMEWORK", sectionBatchId, subjectId, title, description, dueDate });
    setTitle("");
    setDescription("");
    router.refresh();
  };

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Assign New Homework</h3>
      <form onSubmit={submit} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment title" className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
        </div>
        <textarea required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Instructions..." className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
        <Button type="submit" size="sm" variant="outline">Publish Homework</Button>
      </form>
    </PanelCard>
  );
}

export function ClassTeacherStudentPanel({
  academicUnitId,
  unitName,
  sectionBatchId,
  sectionName,
  students,
}: {
  academicUnitId: string;
  unitName: string;
  sectionBatchId: string;
  sectionName: string;
  students: Array<{ id: string; roll_no: string; full_name: string; login_id?: string; parent_name?: string; parent_mobile?: string }>;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("Male");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [relationship, setRelationship] = useState("Guardian");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [slip, setSlip] = useState("");

  const registerStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setSlip("");
    try {
      const res = await fetch("/api/erp/teacher/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REGISTER_STUDENT",
          fullName,
          rollNo,
          academicUnitId,
          sectionBatchId,
          dateOfBirth,
          gender,
          address,
          email,
          parentName,
          parentMobile,
          parentEmail,
          relationship,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Unable to register student.");
        return;
      }
      setSlip(
        `Registered ${fullName} (${unitName} ${sectionName}) • Student 10-Digit Login ID: ${json.studentLoginId} | Temp Password: ${json.studentInitialPassword} • Parent 10-Digit Login ID: ${json.parentLoginId} | Temp Password: ${json.parentInitialPassword}`,
      );
      setFullName("");
      setRollNo("");
      setDateOfBirth("");
      setAddress("");
      setEmail("");
      setParentName("");
      setParentMobile("");
      setParentEmail("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const resetCredential = async (studentId: string, studentName: string) => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/erp/teacher/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESET_CREDENTIAL", studentId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Unable to reset password.");
        return;
      }
      setSlip(
        `Password Reset for ${studentName} • Login ID: ${json.loginId} | Temporary 12-Char Password: ${json.temporaryPassword}`,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Class Teacher: Register Student &amp; Parent ({unitName} • {sectionName})</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Automatically generates a unique 10-digit Login ID &amp; 12-character temporary password scoped strictly to your assigned class.
          </p>
        </div>
        <StatusBadge tone="primary">{students.length} Enrolled</StatusBadge>
      </div>

      {slip && <InlineCallout tone="success" title="Share Credentials Securely (User Must Change Password After Login)" message={slip} />}
      {err && <InlineCallout tone="danger" title="Registration Blocked" message={err} />}

      <form onSubmit={registerStudent} className="grid gap-2.5 sm:grid-cols-3">
        <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Student Full Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="Roll No *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} title="Date of Birth" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <select value={gender} onChange={(e) => setGender(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Student Email (optional)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Residential Address" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="Parent / Guardian Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required value={parentMobile} onChange={(e) => setParentMobile(e.target.value)} placeholder="Parent Mobile Number *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} placeholder="Parent Email (optional)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Relationship" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" size="sm" variant="primary" disabled={busy}>
            Register Student &amp; Generate 10-Digit IDs
          </Button>
        </div>
      </form>

      {students.length > 0 && (
        <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] text-xs">
          {students.map((st) => (
            <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div>
                <span className="font-semibold">{st.full_name}</span>
                <span className="ml-2 text-[var(--muted-foreground)]">Roll {st.roll_no}</span>
                {st.login_id && <span className="ml-2 font-mono text-[var(--primary)]">ID: {st.login_id}</span>}
                {st.parent_name && <span className="ml-2 text-[var(--muted-foreground)]">• Guardian: {st.parent_name} ({st.parent_mobile})</span>}
              </div>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void resetCredential(st.id, st.full_name)}>
                Reset 12-Char Pass
              </Button>
            </div>
          ))}
        </div>
      )}
    </PanelCard>
  );
}
