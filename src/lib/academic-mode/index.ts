export type AcademicMode = "SCHOOL" | "COLLEGE";

export interface ModeVocabulary {
  mode: AcademicMode;
  modeLabel: string;
  institutionNoun: string;
  unitSingular: string;
  unitPlural: string;
  sectionSingular: string;
  sectionPlural: string;
  leadTitle: string;
  meetingTitle: string;
  examTitle: string;
  reportCardTitle: string;
  transportLabel: string;
  progressionLabel: string;
  supportsSemesters: boolean;
  supportsCredits: boolean;
}

const SCHOOL_VOCABULARY: ModeVocabulary = {
  mode: "SCHOOL",
  modeLabel: "School Mode",
  institutionNoun: "School",
  unitSingular: "Standard",
  unitPlural: "Standards",
  sectionSingular: "Division",
  sectionPlural: "Divisions",
  leadTitle: "Class Teacher",
  meetingTitle: "Parent PTM",
  examTitle: "Annual / Term Exam",
  reportCardTitle: "School Report Card",
  transportLabel: "School Bus",
  progressionLabel: "Annual Promotion",
  supportsSemesters: false,
  supportsCredits: false,
};

const COLLEGE_VOCABULARY: ModeVocabulary = {
  mode: "COLLEGE",
  modeLabel: "College Mode",
  institutionNoun: "College",
  unitSingular: "Course",
  unitPlural: "Courses",
  sectionSingular: "Division / Batch",
  sectionPlural: "Divisions / Batches",
  leadTitle: "Class Coordinator",
  meetingTitle: "Parent / Student Meetings",
  examTitle: "Semester Examination",
  reportCardTitle: "Semester Grade Card",
  transportLabel: "College Transport",
  progressionLabel: "Semester Progression",
  supportsSemesters: true,
  supportsCredits: true,
};

export function getModeVocabulary(mode: string | null | undefined): ModeVocabulary {
  return mode === "COLLEGE" ? COLLEGE_VOCABULARY : SCHOOL_VOCABULARY;
}

export interface HierarchyTemplate {
  key: string;
  name: string;
  academicMode: AcademicMode;
  description: string;
  units: Array<{
    name: string;
    kind: "STANDARD" | "COURSE";
    department: string;
    sections: Array<{ name: string; semesterLabel: string }>;
    subjects: Array<{ code: string; name: string; maxMarks: number; passMarks: number; credits: number }>;
  }>;
  feeCategories: Array<{ title: string; category: string; amount: number; installmentLabel: string }>;
}

export const STARTER_TEMPLATES: HierarchyTemplate[] = [
  {
    key: "K12_CBSE",
    name: "K-12 School (CBSE / ICSE / State)",
    academicMode: "SCHOOL",
    description: "Standards 1–10 with Divisions A/B, Term Exams, and School Bus Fee Heads.",
    units: [
      {
        name: "Standard 9",
        kind: "STANDARD",
        department: "Secondary",
        sections: [{ name: "Division A", semesterLabel: "" }, { name: "Division B", semesterLabel: "" }],
        subjects: [
          { code: "MATH-09", name: "Mathematics", maxMarks: 100, passMarks: 35, credits: 5 },
          { code: "SCI-09", name: "Science", maxMarks: 100, passMarks: 35, credits: 5 },
          { code: "ENG-09", name: "English", maxMarks: 100, passMarks: 35, credits: 4 },
        ],
      },
      {
        name: "Standard 10",
        kind: "STANDARD",
        department: "Secondary",
        sections: [{ name: "Division A", semesterLabel: "" }, { name: "Division B", semesterLabel: "" }],
        subjects: [
          { code: "MATH-10", name: "Mathematics", maxMarks: 100, passMarks: 35, credits: 5 },
          { code: "SCI-10", name: "Integrated Science", maxMarks: 100, passMarks: 35, credits: 5 },
          { code: "SOC-10", name: "Social Studies", maxMarks: 100, passMarks: 35, credits: 4 },
        ],
      },
    ],
    feeCategories: [
      { title: "Annual Tuition Fee (Term 1)", category: "TUITION", amount: 24000, installmentLabel: "Term 1" },
      { title: "Science & Computer Lab Fee", category: "LAB", amount: 4500, installmentLabel: "Annual" },
      { title: "School Bus Transport Fee", category: "TRANSPORT", amount: 6000, installmentLabel: "Quarterly" },
    ],
  },
  {
    key: "JUNIOR_COLLEGE",
    name: "Junior College (FYJC / SYJC)",
    academicMode: "COLLEGE",
    description: "Science & Commerce streams with Batches, Practical Labs, and Board Assessment.",
    units: [
      {
        name: "FYJC Science",
        kind: "COURSE",
        department: "Science",
        sections: [{ name: "Batch S1", semesterLabel: "Year 1" }, { name: "Batch S2", semesterLabel: "Year 1" }],
        subjects: [
          { code: "PHY-11", name: "Physics", maxMarks: 100, passMarks: 35, credits: 4 },
          { code: "CHEM-11", name: "Chemistry", maxMarks: 100, passMarks: 35, credits: 4 },
          { code: "MATH-11", name: "Mathematics", maxMarks: 100, passMarks: 35, credits: 4 },
        ],
      },
      {
        name: "SYJC Commerce",
        kind: "COURSE",
        department: "Commerce",
        sections: [{ name: "Batch C1", semesterLabel: "Year 2" }],
        subjects: [
          { code: "ACC-12", name: "Book Keeping & Accountancy", maxMarks: 100, passMarks: 35, credits: 4 },
          { code: "ECO-12", name: "Economics", maxMarks: 100, passMarks: 35, credits: 4 },
        ],
      },
    ],
    feeCategories: [
      { title: "Junior College Tuition", category: "TUITION", amount: 32000, installmentLabel: "Term 1" },
      { title: "Laboratory & Practical Fee", category: "LAB", amount: 6500, installmentLabel: "Annual" },
    ],
  },
  {
    key: "ENGINEERING_COLLEGE",
    name: "Engineering / Degree College",
    academicMode: "COLLEGE",
    description: "Courses -> Departments -> Semesters -> Batches with Credits & 10-Point CGPA.",
    units: [
      {
        name: "B.Tech Computer Science",
        kind: "COURSE",
        department: "Computer Science & Engineering",
        sections: [
          { name: "Batch B1", semesterLabel: "Semester 4" },
          { name: "Batch B2", semesterLabel: "Semester 6" },
        ],
        subjects: [
          { code: "CS401", name: "Operating Systems", maxMarks: 100, passMarks: 40, credits: 4 },
          { code: "CS402", name: "Database Management Systems", maxMarks: 100, passMarks: 40, credits: 4 },
          { code: "CS403", name: "Computer Networks", maxMarks: 100, passMarks: 40, credits: 4 },
        ],
      },
    ],
    feeCategories: [
      { title: "Semester Tuition & Academic Fee", category: "TUITION", amount: 64000, installmentLabel: "Semester" },
      { title: "Exam & University Registration", category: "EXAM", amount: 3500, installmentLabel: "Semester" },
    ],
  },
];
