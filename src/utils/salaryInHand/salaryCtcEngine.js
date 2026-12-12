/**
 * Educational CTC-to-in-hand illustration.
 *
 * The recovered monthly salary engine remains the tax and PF authority.
 * This layer only converts an annual CTC and disclosed payroll assumptions
 * into the monthly inputs that engine already understands.
 */

import {
  calculateSalaryInHandEstimate,
  calculateSalaryProvidentFund,
} from "./salaryInHandEngine.js";
import {
  SALARY_ESTIMATE_STATUS,
  SALARY_MONTHS_IN_YEAR,
  SALARY_TAX_REGIMES,
} from "./salaryInHandRules.js";
import {
  SALARY_CTC_DEFAULTS,
  SALARY_GRATUITY_DAYS,
  SALARY_GRATUITY_MONTH_DIVISOR,
  SALARY_PROFESSIONAL_TAX_ANNUAL_CAP,
} from "./salaryCtcRules.js";

function isUsableNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function readNumber(value, fallback) {
  if (value === undefined || value === null) return { ok: true, value: fallback };
  if (!isUsableNumber(value)) return { ok: false, reason: "non-finite-input" };
  if (value < 0) return { ok: false, reason: "negative-input" };
  return { ok: true, value };
}

function invalidResult(reason, details = {}) {
  return {
    ok: false,
    status: SALARY_ESTIMATE_STATUS.INVALID,
    reason,
    ...details,
    estimatedAnnualTax: null,
    estimatedMonthlyTax: null,
    estimatedMonthlyTakeHome: null,
    estimatedAnnualTakeHome: null,
  };
}

function outOfScopeResult(reason, details = {}) {
  return {
    ok: false,
    status: SALARY_ESTIMATE_STATUS.OUT_OF_SCOPE,
    reason,
    ...details,
    estimatedAnnualTax: null,
    estimatedMonthlyTax: null,
    estimatedMonthlyTakeHome: null,
    estimatedAnnualTakeHome: null,
  };
}

export function calculateSalaryCtcEstimate(rawInput = {}) {
  const input = rawInput ?? {};
  if (typeof input !== "object") return invalidResult("missing-input");

  const annualCtc = readNumber(input.annualCtc, SALARY_CTC_DEFAULTS.annualCtc);
  const basicPercent = readNumber(input.basicPercentOfCtc, SALARY_CTC_DEFAULTS.basicPercentOfCtc);
  const monthlyDa = readNumber(
    input.monthlyDearnessAllowance,
    SALARY_CTC_DEFAULTS.monthlyDearnessAllowance,
  );
  const hraPercent = readNumber(input.hraPercentOfBasic, SALARY_CTC_DEFAULTS.hraPercentOfBasic);
  const annualBonus = readNumber(input.annualBonus, SALARY_CTC_DEFAULTS.annualBonus);
  const monthlyProfessionalTax = readNumber(
    input.monthlyProfessionalTax,
    SALARY_CTC_DEFAULTS.monthlyProfessionalTax,
  );
  const monthlyOtherDeductions = readNumber(
    input.monthlyOtherDeductions,
    SALARY_CTC_DEFAULTS.monthlyOtherDeductions,
  );
  const annualHraExemption = readNumber(
    input.annualHraExemption,
    SALARY_CTC_DEFAULTS.annualHraExemption,
  );
  const annualScheduleXvDeductions = readNumber(
    input.annualScheduleXvDeductions,
    SALARY_CTC_DEFAULTS.annualScheduleXvDeductions,
  );

  for (const field of [
    annualCtc,
    basicPercent,
    monthlyDa,
    hraPercent,
    annualBonus,
    monthlyProfessionalTax,
    monthlyOtherDeductions,
    annualHraExemption,
    annualScheduleXvDeductions,
  ]) {
    if (!field.ok) return invalidResult(field.reason);
  }

  if (basicPercent.value <= 0 || basicPercent.value > 100) {
    return invalidResult("invalid-basic-percent");
  }
  if (hraPercent.value > 100) return invalidResult("invalid-hra-percent");
  if (annualBonus.value > annualCtc.value) return invalidResult("bonus-above-ctc");

  const includeEmployerPfInCtc = input.includeEmployerPfInCtc ?? SALARY_CTC_DEFAULTS.includeEmployerPfInCtc;
  const includeGratuityInCtc = input.includeGratuityInCtc ?? SALARY_CTC_DEFAULTS.includeGratuityInCtc;
  const epsMember = input.epsMember ?? SALARY_CTC_DEFAULTS.epsMember;
  const higherWageContribution = input.higherWageContribution ?? SALARY_CTC_DEFAULTS.higherWageContribution;
  if (
    typeof includeEmployerPfInCtc !== "boolean"
    || typeof includeGratuityInCtc !== "boolean"
    || typeof epsMember !== "boolean"
    || typeof higherWageContribution !== "boolean"
  ) {
    return invalidResult("invalid-boolean");
  }

  const regime = input.regime ?? SALARY_TAX_REGIMES.DEFAULT;
  if (regime !== SALARY_TAX_REGIMES.DEFAULT && regime !== SALARY_TAX_REGIMES.OPT_OUT) {
    return invalidResult("invalid-regime");
  }

  const monthlyBasic = (annualCtc.value * basicPercent.value) / 100 / SALARY_MONTHS_IN_YEAR;
  const monthlyPfWages = monthlyBasic + monthlyDa.value;
  const providentFund = calculateSalaryProvidentFund({
    monthlyPfWages,
    higherWageContribution,
    epsMember,
  });

  const annualGratuityProvision = includeGratuityInCtc
    ? (monthlyPfWages / SALARY_GRATUITY_MONTH_DIVISOR) * SALARY_GRATUITY_DAYS
    : 0;
  const annualEmployerPfInCtc = includeEmployerPfInCtc
    ? providentFund.employerProvidentTotal * SALARY_MONTHS_IN_YEAR
    : 0;
  const annualGrossCash = annualCtc.value - annualEmployerPfInCtc - annualGratuityProvision;
  if (!Number.isFinite(annualGrossCash) || annualGrossCash < 0) {
    return invalidResult("ctc-employer-cost-exceeds-ctc");
  }
  if (annualBonus.value > annualGrossCash) {
    return invalidResult("bonus-above-gross");
  }

  const monthlyGrossCash = annualGrossCash / SALARY_MONTHS_IN_YEAR;
  const monthlyHra = (monthlyBasic * hraPercent.value) / 100;
  const monthlyOtherCashAllowances =
    monthlyGrossCash - monthlyBasic - monthlyDa.value - monthlyHra;
  if (monthlyOtherCashAllowances < -0.01) {
    return invalidResult("ctc-structure-does-not-fit");
  }

  const annualProfessionalTaxEntered = monthlyProfessionalTax.value * SALARY_MONTHS_IN_YEAR;
  const professionalTaxCapped = annualProfessionalTaxEntered > SALARY_PROFESSIONAL_TAX_ANNUAL_CAP;
  const annualProfessionalTaxApplied = Math.min(
    annualProfessionalTaxEntered,
    SALARY_PROFESSIONAL_TAX_ANNUAL_CAP,
  );
  const monthlyProfessionalTaxApplied = annualProfessionalTaxApplied / SALARY_MONTHS_IN_YEAR;

  const monthly = calculateSalaryInHandEstimate({
    monthlyBasic,
    monthlyDearnessAllowance: monthlyDa.value,
    monthlyHra,
    monthlyOtherCashAllowances: Math.max(0, monthlyOtherCashAllowances),
    monthlyPfWages,
    higherWageContribution,
    epsMember,
    monthlyProfessionalTax: monthlyProfessionalTaxApplied,
    annualHraExemption: annualHraExemption.value,
    annualScheduleXvDeductions: annualScheduleXvDeductions.value,
    regime,
    payrollMonth: input.payrollMonth,
  });

  const shared = {
    annualCtc: annualCtc.value,
    basicPercentOfCtc: basicPercent.value,
    hraPercentOfBasic: hraPercent.value,
    annualBonus: annualBonus.value,
    includeEmployerPfInCtc,
    includeGratuityInCtc,
    monthlyBasic,
    monthlyDearnessAllowance: monthlyDa.value,
    monthlyHra,
    monthlyOtherCashAllowances: Math.max(0, monthlyOtherCashAllowances),
    monthlyGrossCash,
    annualGrossCash,
    monthlyPfWages,
    annualGratuityProvision,
    annualEmployerPfInCtc,
    annualProfessionalTaxEntered,
    annualProfessionalTaxApplied,
    professionalTaxCapped,
    monthlyProfessionalTaxApplied,
    monthlyOtherDeductions: monthlyOtherDeductions.value,
    ...providentFund,
  };

  if (!monthly.ok) {
    if (monthly.status === SALARY_ESTIMATE_STATUS.OUT_OF_SCOPE) {
      return outOfScopeResult(monthly.reason, { ...shared, ...monthly });
    }
    return invalidResult(monthly.reason, { ...shared, ...monthly });
  }

  const annualOtherDeductions = monthlyOtherDeductions.value * SALARY_MONTHS_IN_YEAR;
  const estimatedAnnualTakeHome =
    monthly.estimatedMonthlyTakeHome * SALARY_MONTHS_IN_YEAR - annualOtherDeductions;
  const estimatedMonthlyTakeHome = estimatedAnnualTakeHome / SALARY_MONTHS_IN_YEAR;

  if (!Number.isFinite(estimatedAnnualTakeHome) || estimatedMonthlyTakeHome < 0) {
    return invalidResult("cash-deductions-exceed-gross", shared);
  }

  const employeeAnnualDeductions =
    monthly.employeeEpf * SALARY_MONTHS_IN_YEAR
    + annualProfessionalTaxApplied
    + annualOtherDeductions;
  const reconciledAnnualTakeHome =
    annualGrossCash - employeeAnnualDeductions - monthly.estimatedAnnualTax;

  return {
    ok: true,
    status: SALARY_ESTIMATE_STATUS.ESTIMATED,
    reason: null,
    ...shared,
    ...monthly,
    monthlyProfessionalTax: monthlyProfessionalTaxApplied,
    estimatedMonthlyTakeHome,
    estimatedAnnualTakeHome,
    employeeAnnualDeductions,
    employerAnnualCost: annualEmployerPfInCtc + annualGratuityProvision,
    reconciledAnnualTakeHome,
    monthlyAnnualReconciled: Math.abs(reconciledAnnualTakeHome - estimatedAnnualTakeHome) < 1e-6,
  };
}
