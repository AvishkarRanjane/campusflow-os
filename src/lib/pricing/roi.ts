export interface RoiInput {
  students: number;
  staff: number;
  monthlyClericalHours: number;
  hourlyStaffCostInr?: number;
}

export interface RoiEstimate {
  estimatedHoursSavedMonthly: number;
  estimatedAnnualHoursSaved: number;
  estimatedMonthlyCostSavingsInr: number;
  estimatedAnnualCostSavingsInr: number;
  recommendedPlanSlug: "starter" | "professional" | "enterprise" | "custom";
  disclaimer: string;
}

export function calculateInstitutionalRoi(input: RoiInput): RoiEstimate {
  const students = Math.max(50, Math.min(50000, Math.round(input.students)));
  const staff = Math.max(5, Math.min(5000, Math.round(input.staff)));
  const clerical = Math.max(10, Math.min(4000, Math.round(input.monthlyClericalHours)));
  const rate = input.hourlyStaffCostInr ?? 320;

  // Conservative illustrative automation factor (48% reduction on repetitive attendance, receipt, and report tasks)
  const efficiencyFactor = 0.48;
  const estimatedHoursSavedMonthly = Math.round(clerical * efficiencyFactor + students * 0.04 + staff * 0.15);
  const estimatedAnnualHoursSaved = estimatedHoursSavedMonthly * 12;
  const estimatedMonthlyCostSavingsInr = estimatedHoursSavedMonthly * rate;
  const estimatedAnnualCostSavingsInr = estimatedMonthlyCostSavingsInr * 12;

  let recommendedPlanSlug: RoiEstimate["recommendedPlanSlug"] = "starter";
  if (students > 8000) recommendedPlanSlug = "custom";
  else if (students > 2000) recommendedPlanSlug = "enterprise";
  else if (students > 500) recommendedPlanSlug = "professional";

  return {
    estimatedHoursSavedMonthly,
    estimatedAnnualHoursSaved,
    estimatedMonthlyCostSavingsInr,
    estimatedAnnualCostSavingsInr,
    recommendedPlanSlug,
    disclaimer:
      "Illustrative estimate based on user-supplied clerical hours and average administrative overhead reduction; actual institutional savings depend on adoption and workflows.",
  };
}

export function formatRequestCode(sequenceNumber: number, year = 2026): string {
  return `CF-REQ-${year}-${String(sequenceNumber).padStart(3, "0")}`;
}
