/**
 * Pure educational salary / take-home estimator for a steady month from
 * October 2026. Statutory assumptions live in salaryInHandRules.js.
 *
 * Employer EPF is the rounded 12% employer share minus rounded EPS.
 * Estimated monthly tax is estimated annual tax divided by 12. It is not
 * a section 392 deduction.
 */

import {
  SALARY_EDUCATIONAL_INCOME_CAP,
  SALARY_EMPLOYEE_RATE_DENOMINATOR,
  SALARY_EMPLOYEE_RATE_NUMERATOR,
  SALARY_EPS_RATE_DENOMINATOR,
  SALARY_EPS_RATE_NUMERATOR,
  SALARY_ESTIMATE_STATUS,
  SALARY_HEALTH_AND_EDUCATION_CESS_RATE,
  SALARY_MAX_MONTHLY_INPUT,
  SALARY_MONTHS_IN_YEAR,
  SALARY_PERIOD,
  SALARY_PF_WAGE_CEILING,
  SALARY_SCHEDULE_XV_CAP,
  SALARY_TAX_REGIMES,
  getSalaryRebateRule,
  getSalarySlabs,
  getSalaryStandardDeductionCap,
} from "./salaryInHandRules.js";

const HALF_RUPEE = 0.5;
const ROUNDING_TOLERANCE = 1e-9;
const REQUIRED_MONEY_FIELDS = [
  "monthlyBasic",
  "monthlyDearnessAllowance",
  "monthlyHra",
  "monthlyOtherCashAllowances",
  "monthlyPfWages",
];

function emptyMoneyResult() {
  return {
    estimatedAnnualTax: null,
    estimatedMonthlyTax: null,
    estimatedMonthlyTakeHome: null,
  };
}

function invalidResult(reason) {
  return {
    ok: false,
    status: SALARY_ESTIMATE_STATUS.INVALID,
    reason,
    period: SALARY_PERIOD,
    surchargeModelled: false,
    ...emptyMoneyResult(),
  };
}

function outOfScopeResult(reason, details = {}) {
  return {
    ok: false,
    status: SALARY_ESTIMATE_STATUS.OUT_OF_SCOPE,
    reason,
    period: SALARY_PERIOD,
    surchargeModelled: false,
    slabTax: null,
    rebate: null,
    marginalRelief: null,
    taxAfterRebateOrRelief: null,
    cess: null,
    ...details,
    ...emptyMoneyResult(),
  };
}

function isUsableNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function readMoney(value, maximum) {
  if (!isUsableNumber(value)) return { ok: false, reason: "non-finite-input" };
  if (value < 0) return { ok: false, reason: "negative-input" };
  if (value > maximum) return { ok: false, reason: "input-above-limit" };
  return { ok: true, value };
}

/**
 * Nearest rupee. Fifty paise or more rounds upward.
 * A tiny tolerance keeps binary fractions such as 2082.499999999 on the
 * statutory half-up side of ₹0.50.
 */
export function roundSalaryRupee(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  const rupees = Math.trunc(numeric);
  const remainder = numeric - rupees;
  if (remainder + ROUNDING_TOLERANCE >= HALF_RUPEE) return rupees + 1;
  return rupees;
}

function roundedRate(wage, numerator, denominator) {
  return roundSalaryRupee((wage * numerator) / denominator);
}

export function calculateSalaryProvidentFund({
  monthlyPfWages,
  higherWageContribution,
  epsMember,
} = {}) {
  const contributionWage = higherWageContribution
    ? monthlyPfWages
    : Math.min(monthlyPfWages, SALARY_PF_WAGE_CEILING);
  const epsWage = epsMember ? Math.min(contributionWage, SALARY_PF_WAGE_CEILING) : 0;
  const employeeEpf = roundedRate(
    contributionWage,
    SALARY_EMPLOYEE_RATE_NUMERATOR,
    SALARY_EMPLOYEE_RATE_DENOMINATOR,
  );
  const employerProvidentTotal = roundedRate(
    contributionWage,
    SALARY_EMPLOYEE_RATE_NUMERATOR,
    SALARY_EMPLOYEE_RATE_DENOMINATOR,
  );
  const employerEps = epsMember
    ? roundedRate(epsWage, SALARY_EPS_RATE_NUMERATOR, SALARY_EPS_RATE_DENOMINATOR)
    : 0;
  const employerEpf = Math.max(0, employerProvidentTotal - employerEps);

  return {
    monthlyPfWages,
    contributionWage,
    epsWage,
    ceilingApplied: !higherWageContribution && monthlyPfWages > SALARY_PF_WAGE_CEILING,
    higherWageContribution,
    epsMember,
    employeeEpf,
    employerProvidentTotal,
    employerEps,
    employerEpf,
  };
}

export function calculateSalarySlabTax(taxableIncome, regime = SALARY_TAX_REGIMES.DEFAULT) {
  const income = taxableIncome;
  if (!Number.isFinite(income) || income <= 0) return 0;

  let tax = 0;
  for (const { from, to, rate } of getSalarySlabs(regime)) {
    if (income <= from) break;
    const amountInBand = Math.min(income, to) - from;
    if (amountInBand > 0) tax += amountInBand * rate;
  }

  return Number.isFinite(tax) ? tax : null;
}

export function calculateSalaryRebate({ regime, taxableIncome, slabTax } = {}) {
  const rule = getSalaryRebateRule(regime);
  if (taxableIncome <= 0 || slabTax <= 0) return 0;
  if (taxableIncome > rule.maxTaxableIncome) return 0;
  return Math.min(rule.maxRebate, slabTax);
}

/**
 * Section 156(2)(b). When default-regime total income exceeds ₹12,00,000
 * and slab tax exceeds that excess, relief reduces tax before cess to the
 * excess. Opt-out has no matching relief in this estimator.
 */
export function calculateSalaryMarginalRelief({ regime, taxableIncome, slabTax } = {}) {
  if (regime !== SALARY_TAX_REGIMES.DEFAULT) return 0;
  const threshold = getSalaryRebateRule(regime).maxTaxableIncome;
  if (taxableIncome <= threshold || slabTax <= 0) return 0;
  const excessIncome = taxableIncome - threshold;
  if (slabTax <= excessIncome) return 0;
  return slabTax - excessIncome;
}

function parsePayrollMonth(payrollMonth) {
  if (payrollMonth === undefined || payrollMonth === null || payrollMonth === "") {
    return { ok: true, payrollMonth: SALARY_PERIOD.steadyPayrollFrom, assumedSteadyMonth: true };
  }
  if (typeof payrollMonth !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/u.test(payrollMonth)) {
    return { ok: false, reason: "invalid-payroll-month" };
  }
  return { ok: true, payrollMonth, assumedSteadyMonth: false };
}

function readRequiredMoney(input) {
  const values = {};
  for (const field of REQUIRED_MONEY_FIELDS) {
    if (!(field in input) || input[field] === undefined || input[field] === null) {
      return { ok: false, reason: "missing-input", field };
    }
    const money = readMoney(input[field], SALARY_MAX_MONTHLY_INPUT);
    if (!money.ok) return { ok: false, reason: money.reason, field };
    values[field] = money.value;
  }
  return { ok: true, values };
}

export function calculateSalaryInHandEstimate(rawInput = {}) {
  const input = rawInput ?? {};
  if (typeof input !== "object") return invalidResult("missing-input");

  const money = readRequiredMoney(input);
  if (!money.ok) return invalidResult(money.reason);

  if (input.regime !== SALARY_TAX_REGIMES.DEFAULT && input.regime !== SALARY_TAX_REGIMES.OPT_OUT) {
    return invalidResult("invalid-regime");
  }
  if (typeof input.epsMember !== "boolean" || typeof input.higherWageContribution !== "boolean") {
    return invalidResult("invalid-boolean");
  }

  const professionalTax = readMoney(input.monthlyProfessionalTax ?? 0, SALARY_MAX_MONTHLY_INPUT);
  if (!professionalTax.ok) return invalidResult(professionalTax.reason);
  const annualExemptionInput = readMoney(
    input.annualHraExemption ?? 0,
    SALARY_MAX_MONTHLY_INPUT * SALARY_MONTHS_IN_YEAR,
  );
  if (!annualExemptionInput.ok) return invalidResult(annualExemptionInput.reason);
  const scheduleInput = readMoney(
    input.annualScheduleXvDeductions ?? 0,
    SALARY_MAX_MONTHLY_INPUT * SALARY_MONTHS_IN_YEAR,
  );
  if (!scheduleInput.ok) return invalidResult(scheduleInput.reason);

  const payroll = parsePayrollMonth(input.payrollMonth);
  if (!payroll.ok) return invalidResult(payroll.reason);
  if (payroll.payrollMonth < SALARY_PERIOD.steadyPayrollFrom) {
    return outOfScopeResult("payroll-month-before-october-2026", {
      payrollMonth: payroll.payrollMonth,
    });
  }

  const regime = input.regime;
  const optOut = regime === SALARY_TAX_REGIMES.OPT_OUT;
  const monthlyGrossCash =
    money.values.monthlyBasic
    + money.values.monthlyDearnessAllowance
    + money.values.monthlyHra
    + money.values.monthlyOtherCashAllowances;
  const annualGrossCash = monthlyGrossCash * SALARY_MONTHS_IN_YEAR;
  const annualHraReceived = money.values.monthlyHra * SALARY_MONTHS_IN_YEAR;
  if (!Number.isFinite(monthlyGrossCash) || !Number.isFinite(annualGrossCash)) {
    return invalidResult("non-finite-result");
  }

  const providentFund = calculateSalaryProvidentFund({
    monthlyPfWages: money.values.monthlyPfWages,
    higherWageContribution: input.higherWageContribution,
    epsMember: input.epsMember,
  });

  const hraExemptionDisallowed = !optOut && annualExemptionInput.value > 0;
  const hraExemptionCapped = optOut && annualExemptionInput.value > annualHraReceived;
  const annualHraExemptionApplied = optOut
    ? Math.min(annualExemptionInput.value, annualHraReceived, annualGrossCash)
    : 0;
  const salaryAfterExemption = Math.max(0, annualGrossCash - annualHraExemptionApplied);
  const standardDeduction = Math.min(
    salaryAfterExemption,
    getSalaryStandardDeductionCap(regime),
  );
  const annualProfessionalTax = professionalTax.value * SALARY_MONTHS_IN_YEAR;
  const salaryAfterStandardDeduction = Math.max(0, salaryAfterExemption - standardDeduction);
  const professionalTaxDeductedFromTax = optOut
    ? Math.min(annualProfessionalTax, salaryAfterStandardDeduction)
    : 0;
  const professionalTaxDeductionLimited =
    optOut && annualProfessionalTax > professionalTaxDeductedFromTax;
  const incomeUnderSalaries = Math.max(
    0,
    salaryAfterStandardDeduction - professionalTaxDeductedFromTax,
  );

  const scheduleXvDisallowed = !optOut && scheduleInput.value > 0;
  const scheduleBeforeIncomeCap = optOut
    ? Math.min(scheduleInput.value, SALARY_SCHEDULE_XV_CAP)
    : 0;
  const scheduleXvCapped = optOut && scheduleInput.value > SALARY_SCHEDULE_XV_CAP;
  const scheduleXvDeductionApplied = Math.min(scheduleBeforeIncomeCap, incomeUnderSalaries);
  const scheduleXvLimitedByIncome =
    optOut && scheduleBeforeIncomeCap > scheduleXvDeductionApplied;
  const taxableIncome = Math.max(0, incomeUnderSalaries - scheduleXvDeductionApplied);

  const shared = {
    period: SALARY_PERIOD,
    payrollMonth: payroll.payrollMonth,
    assumedSteadyMonth: payroll.assumedSteadyMonth,
    regime,
    monthlyBasic: money.values.monthlyBasic,
    monthlyDearnessAllowance: money.values.monthlyDearnessAllowance,
    monthlyHra: money.values.monthlyHra,
    monthlyOtherCashAllowances: money.values.monthlyOtherCashAllowances,
    monthlyGrossCash,
    annualGrossCash,
    ...providentFund,
    monthlyProfessionalTax: professionalTax.value,
    annualHraExemptionApplied,
    hraExemptionDisallowed,
    hraExemptionCapped,
    standardDeduction,
    professionalTaxDeductedFromTax,
    professionalTaxDeductionLimited,
    incomeUnderSalaries,
    scheduleXvDeductionApplied,
    scheduleXvDisallowed,
    scheduleXvCapped,
    scheduleXvLimitedByIncome,
    taxableIncome,
    surchargeModelled: false,
  };

  if (taxableIncome > SALARY_EDUCATIONAL_INCOME_CAP) {
    return outOfScopeResult("taxable-income-above-educational-cap", shared);
  }

  const slabTax = calculateSalarySlabTax(taxableIncome, regime);
  const rebate = calculateSalaryRebate({ regime, taxableIncome, slabTax });
  const marginalRelief = calculateSalaryMarginalRelief({ regime, taxableIncome, slabTax });
  const taxAfterRebateOrRelief = Math.max(0, slabTax - rebate - marginalRelief);
  const cess = taxAfterRebateOrRelief * SALARY_HEALTH_AND_EDUCATION_CESS_RATE;
  const estimatedAnnualTax = taxAfterRebateOrRelief + cess;
  const estimatedMonthlyTax = estimatedAnnualTax / SALARY_MONTHS_IN_YEAR;
  const estimatedMonthlyTakeHome =
    monthlyGrossCash
    - providentFund.employeeEpf
    - professionalTax.value
    - estimatedMonthlyTax;

  if (
    !Number.isFinite(slabTax)
    || !Number.isFinite(estimatedAnnualTax)
    || !Number.isFinite(estimatedMonthlyTakeHome)
  ) {
    return invalidResult("non-finite-result");
  }

  if (estimatedMonthlyTakeHome < 0) {
    return {
      ...invalidResult("cash-deductions-exceed-gross"),
      ...shared,
      ...emptyMoneyResult(),
    };
  }

  return {
    ok: true,
    status: SALARY_ESTIMATE_STATUS.ESTIMATED,
    reason: null,
    ...shared,
    slabTax,
    rebate,
    marginalRelief,
    taxAfterRebateOrRelief,
    cess,
    estimatedAnnualTax,
    estimatedMonthlyTax,
    estimatedMonthlyTakeHome,
  };
}
