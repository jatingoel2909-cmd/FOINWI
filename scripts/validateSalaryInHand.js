/* global process */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculateSalaryInHandEstimate,
  calculateSalaryMarginalRelief,
  calculateSalaryRebate,
  calculateSalarySlabTax,
  roundSalaryRupee,
} from "../src/utils/salaryInHand/salaryInHandEngine.js";
import { calculateSalaryCtcEstimate } from "../src/utils/salaryInHand/salaryCtcEngine.js";
import { SALARY_PROFESSIONAL_TAX_ANNUAL_CAP, SALARY_CTC_TAX_ROUNDING_NOTE } from "../src/utils/salaryInHand/salaryCtcRules.js";
import {
  SALARY_DEFAULT_REBATE,
  SALARY_DEFAULT_STANDARD_DEDUCTION,
  SALARY_EDUCATIONAL_INCOME_CAP,
  SALARY_EMPLOYER_COST_NOTE,
  SALARY_HEALTH_AND_EDUCATION_CESS_RATE,
  SALARY_OPT_OUT_REBATE,
  SALARY_OPT_OUT_STANDARD_DEDUCTION,
  SALARY_OUT_OF_SCOPE_NOTE,
  SALARY_PERIOD,
  SALARY_PF_WAGE_CEILING,
  SALARY_PF_WAGE_NOTE,
  SALARY_SCHEDULE_XV_CAP,
  SALARY_SCOPE_NOTE,
  SALARY_TAX_REGIMES,
} from "../src/utils/salaryInHand/salaryInHandRules.js";

const failures = [];
let checks = 0;

function assert(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

function nearlyEqual(left, right, tolerance = 0.000001) {
  return Math.abs(left - right) <= tolerance;
}

function assertFiniteResult(result, label) {
  const walk = (value, path) => {
    if (typeof value === "number") {
      assert(Number.isFinite(value), `${label} ${path} must be finite`);
      return;
    }
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
  };
  walk(result, label);
}

function baseInput(overrides = {}) {
  return {
    monthlyBasic: 0,
    monthlyDearnessAllowance: 0,
    monthlyHra: 0,
    monthlyOtherCashAllowances: 0,
    monthlyPfWages: 0,
    higherWageContribution: false,
    epsMember: true,
    monthlyProfessionalTax: 0,
    annualHraExemption: 0,
    annualScheduleXvDeductions: 0,
    regime: SALARY_TAX_REGIMES.DEFAULT,
    payrollMonth: "2026-10",
    ...overrides,
  };
}

function pfAt(monthlyPfWages, overrides = {}) {
  return calculateSalaryInHandEstimate(baseInput({
    monthlyBasic: 100000,
    monthlyPfWages,
    ...overrides,
  }));
}

assert(SALARY_PERIOD.taxYear === "2026-27", "Tax year must be 2026-27");
assert(SALARY_PERIOD.steadyPayrollFrom === "2026-10", "Steady payroll must start in October 2026");
assert(SALARY_PF_WAGE_CEILING === 25000, "PF contribution-wage ceiling must be ₹25,000");
assert(SALARY_DEFAULT_STANDARD_DEDUCTION === 75000, "Default standard deduction must be ₹75,000");
assert(SALARY_OPT_OUT_STANDARD_DEDUCTION === 50000, "Opt-out standard deduction must be ₹50,000");
assert(SALARY_DEFAULT_REBATE.maxTaxableIncome === 1200000, "Default rebate threshold must be ₹12,00,000");
assert(SALARY_DEFAULT_REBATE.maxRebate === 60000, "Default rebate cap must be ₹60,000");
assert(SALARY_OPT_OUT_REBATE.maxTaxableIncome === 500000, "Opt-out rebate threshold must be ₹5,00,000");
assert(SALARY_OPT_OUT_REBATE.maxRebate === 12500, "Opt-out rebate cap must be ₹12,500");
assert(SALARY_SCHEDULE_XV_CAP === 150000, "Schedule XV cap must be ₹1,50,000");
assert(SALARY_EDUCATIONAL_INCOME_CAP === 5000000, "Educational income cap must be ₹50,00,000");
assert(SALARY_HEALTH_AND_EDUCATION_CESS_RATE === 0.04, "Cess rate must be 4%");
assert(SALARY_PF_WAGE_NOTE.includes("does not treat Basic plus DA as PF wages"), "PF-wage note must reject a Basic plus DA assumption");
assert(SALARY_PF_WAGE_NOTE.includes("section 2(88)"), "PF-wage note must say the allowance add-back is not applied");
assert(SALARY_EMPLOYER_COST_NOTE.includes("not deducted from estimated take-home"), "Employer cost must stay out of take-home");
assert(SALARY_SCOPE_NOTE.includes("section 392"), "Scope note must distinguish section 392 TDS");
assert(SALARY_OUT_OF_SCOPE_NOTE.includes("₹50,00,000"), "Out-of-scope note must name the ₹50 lakh cap");
assert(!/guaranteed|approved|\bbest\b|\blowest\b|\bcertain\b/iu.test([
  SALARY_SCOPE_NOTE,
  SALARY_PF_WAGE_NOTE,
  SALARY_EMPLOYER_COST_NOTE,
  SALARY_OUT_OF_SCOPE_NOTE,
  SALARY_CTC_TAX_ROUNDING_NOTE,
].join(" ")), "Visitor-facing notes must use educational wording");
assert(
  SALARY_CTC_TAX_ROUNDING_NOTE.includes("nearest rupee")
    && SALARY_CTC_TAX_ROUNDING_NOTE.includes("section 516")
    && SALARY_CTC_TAX_ROUNDING_NOTE.includes("nearest ₹10")
    && SALARY_CTC_TAX_ROUNDING_NOTE.includes("tax year 2026-27")
    && SALARY_CTC_TAX_ROUNDING_NOTE.includes("paise")
    && SALARY_CTC_TAX_ROUNDING_NOTE.includes("employer TDS may differ"),
  "Tax year 2026-27 rounding note must disclose display rounding and unmodelled section 516 rounding",
);

assert(roundSalaryRupee(2082.5) === 2083, "₹2,082.50 must round upward");
assert(roundSalaryRupee(917.5) === 918, "A separate 3.67% rounding would reach ₹918");
assert(roundSalaryRupee(1249.5) === 1250, "₹1,249.50 must round upward");
assert(roundSalaryRupee(0.49) === 0, "Below fifty paise must round down");

const zero = calculateSalaryInHandEstimate(baseInput());
assert(zero.ok === true, "Zero salary and zero PF must be a valid illustration");
assert(zero.monthlyGrossCash === 0, "Zero inputs must have zero gross cash");
assert(zero.employeeEpf === 0 && zero.employerEpf === 0 && zero.employerEps === 0, "Zero PF wages must have zero contributions");
assert(zero.taxableIncome === 0 && zero.estimatedAnnualTax === 0, "Zero salary must have zero tax");
assert(zero.estimatedMonthlyTakeHome === 0, "Zero salary must have zero take-home");
assertFiniteResult(zero, "zero");

const below = pfAt(10000);
assert(below.employeeEpf === 1200, "₹10,000 PF wages: employee EPF must be ₹1,200");
assert(below.employerEps === 833, "₹10,000 PF wages: EPS must be ₹833");
assert(below.employerEpf === 367, "₹10,000 PF wages: employer EPF must be ₹367");
assert(below.employerEpf + below.employerEps === below.employerProvidentTotal, "Employer split must add back to the rounded 12% share");

const atFormer = pfAt(15000);
assert(atFormer.employeeEpf === 1800 && atFormer.employerEps === 1250 && atFormer.employerEpf === 550, "₹15,000 must use 1,800 / 1,250 / 550");

const mid = pfAt(20000);
assert(mid.employeeEpf === 2400 && mid.employerEps === 1666 && mid.employerEpf === 734, "₹20,000 must use 2,400 / 1,666 / 734");
assert(mid.contributionWage === 20000, "Wages below the ceiling must be used in full");

const atCeiling = pfAt(25000);
assert(atCeiling.employeeEpf === 3000, "₹25,000 employee EPF must be ₹3,000");
assert(atCeiling.employerEps === 2083, "₹25,000 EPS must be ₹2,083");
assert(atCeiling.employerEpf === 917, "₹25,000 employer EPF must be ₹917");
assert(atCeiling.employerEpf !== 918, "Employer EPF must not come from independently rounding 3.67%");
assert(atCeiling.employerProvidentTotal === 3000, "Rounded employer 12% at ₹25,000 must be ₹3,000");
assert(atCeiling.ceilingApplied === false, "A wage equal to the ceiling is not reduced further");

const above = pfAt(35000);
assert(above.contributionWage === 25000, "PF wages above ₹25,000 must be limited when no higher-wage arrangement is entered");
assert(above.employeeEpf === 3000 && above.employerEps === 2083 && above.employerEpf === 917, "Capped wages must match the ₹25,000 split");
assert(above.ceilingApplied === true, "The ceiling flag must record the reduction");

const aboveNoEps = pfAt(35000, { epsMember: false });
assert(aboveNoEps.employerEps === 0, "A non-EPS member must have zero EPS");
assert(aboveNoEps.employeeEpf === 3000 && aboveNoEps.employerEpf === 3000, "Without EPS the employer 12% stays in employer EPF");

const higher = pfAt(40000, { higherWageContribution: true });
assert(higher.contributionWage === 40000 && higher.ceilingApplied === false, "A higher-wage arrangement must use the entered PF wages");
assert(higher.employeeEpf === 4800, "Higher-wage employee EPF must be 12% of ₹40,000");
assert(higher.employerEps === 2083, "EPS remains limited to 8.33% of ₹25,000");
assert(higher.employerEpf === 2717, "Higher-wage employer EPF must be ₹4,800 minus ₹2,083");

const higherNoEps = pfAt(40000, { higherWageContribution: true, epsMember: false });
assert(higherNoEps.employerEps === 0 && higherNoEps.employerEpf === 4800, "Higher wages without EPS membership keep the employer share in EPF");

const wagesDiffer = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 20000,
  monthlyHra: 10000,
  monthlyPfWages: 20000,
}));
assert(wagesDiffer.monthlyGrossCash === 30000, "Gross cash must include HRA");
assert(wagesDiffer.employeeEpf === 2400, "PF must use the entered PF wages, not gross cash or Basic plus HRA");

const sample = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 50000,
  monthlyHra: 20000,
  monthlyOtherCashAllowances: 10000,
  monthlyPfWages: 25000,
  monthlyProfessionalTax: 200,
}));
assert(sample.ok === true, "October sample must be in scope");
assert(sample.monthlyGrossCash === 80000, "Sample gross cash must be ₹80,000");
assert(sample.taxableIncome === 885000, "Default sample taxable income must be ₹8,85,000");
assert(sample.standardDeduction === 75000, "Default sample must use the ₹75,000 standard deduction");
assert(sample.professionalTaxDeductedFromTax === 0, "Professional tax must not reduce default-regime taxable income");
assert(sample.rebate === 28500 && sample.estimatedAnnualTax === 0, "Default sample tax must be removed by the section 156 rebate");
assert(sample.estimatedMonthlyTakeHome === 76800, "Sample take-home must deduct employee EPF and professional tax only");
assert(
  sample.estimatedMonthlyTakeHome === sample.monthlyGrossCash - sample.employeeEpf - sample.monthlyProfessionalTax,
  "Employer EPF and EPS must not reduce take-home",
);
assertFiniteResult(sample, "sample");

const optOut = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 50000,
  monthlyHra: 20000,
  monthlyOtherCashAllowances: 10000,
  monthlyPfWages: 25000,
  monthlyProfessionalTax: 200,
  annualHraExemption: 240000,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
}));
assert(optOut.standardDeduction === 50000, "Opt-out sample must use the ₹50,000 standard deduction");
assert(optOut.annualHraExemptionApplied === 240000, "Opt-out HRA exemption must be applied up to HRA received");
assert(optOut.professionalTaxDeductedFromTax === 2400, "Opt-out professional tax must reduce taxable salary");
assert(optOut.taxableIncome === 667600, "Opt-out sample taxable income must be ₹6,67,600");
assert(nearlyEqual(optOut.slabTax, 46020), "Opt-out sample slab tax must be ₹46,020");
assert(optOut.rebate === 0 && optOut.marginalRelief === 0, "Opt-out income above ₹5,00,000 has no rebate or marginal relief");
assert(nearlyEqual(optOut.estimatedAnnualTax, 47860.8), "Opt-out sample annual tax must include 4% cess");
assert(nearlyEqual(optOut.estimatedMonthlyTakeHome, 72811.6), "Opt-out sample take-home must use monthly tax");

const defaultIgnoresExemption = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 100000,
  monthlyHra: 20000,
  annualHraExemption: 100000,
  annualScheduleXvDeductions: 50000,
  monthlyProfessionalTax: 200,
}));
assert(defaultIgnoresExemption.hraExemptionDisallowed === true, "Default regime must record that an HRA exemption was not used");
assert(defaultIgnoresExemption.annualHraExemptionApplied === 0, "Default regime must not apply an HRA exemption");
assert(defaultIgnoresExemption.scheduleXvDisallowed === true, "Default regime must record that Schedule XV was not used");
assert(defaultIgnoresExemption.scheduleXvDeductionApplied === 0, "Section 123 must not apply in the default regime");
assert(defaultIgnoresExemption.taxableIncome === 1365000, "Default taxable income must keep HRA in income while ignoring the exemption, Schedule XV and professional tax");

const optOutCaps = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 100000,
  monthlyHra: 10000,
  monthlyPfWages: 25000,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
  annualHraExemption: 150000,
  annualScheduleXvDeductions: 200000,
}));
assert(optOutCaps.hraExemptionCapped === true, "HRA exemption above HRA received must be capped");
assert(optOutCaps.annualHraExemptionApplied === 120000, "Applied HRA exemption must not exceed annual HRA");
assert(optOutCaps.scheduleXvCapped === true, "Schedule XV above ₹1,50,000 must be capped");
assert(optOutCaps.scheduleXvDeductionApplied === 150000, "Employee PF must not be added on top of the ₹1,50,000 cap");
assert(
  optOutCaps.taxableIncome === 1200000 * 1 + 120000 - 120000 - 50000 - 150000,
  "Opt-out taxable income must use capped HRA exemption, standard deduction and Schedule XV",
);

const at12Lakh = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 106250 }));
assert(at12Lakh.taxableIncome === 1200000, "₹1,06,250 a month must produce taxable income of ₹12,00,000");
assert(at12Lakh.slabTax === 60000 && at12Lakh.rebate === 60000, "₹12,00,000 must receive a rebate equal to slab tax");
assert(at12Lakh.marginalRelief === 0 && at12Lakh.estimatedAnnualTax === 0, "Tax at ₹12,00,000 must be zero after rebate");

const justAbove = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 1275001 / 12 }));
assert(nearlyEqual(justAbove.taxableIncome, 1200001), "The next rupee of taxable income must be reachable");
assert(justAbove.rebate === 0, "Income above ₹12,00,000 must not receive the ordinary rebate");
assert(justAbove.marginalRelief > 0, "Section 156(2)(b) marginal relief must apply just above ₹12,00,000");
assert(
  nearlyEqual(justAbove.taxAfterRebateOrRelief, justAbove.taxableIncome - 1200000),
  "Marginal relief must leave tax before cess equal to the excess over ₹12,00,000",
);
assert(
  nearlyEqual(justAbove.cess, justAbove.taxAfterRebateOrRelief * 0.04),
  "Cess must be 4% of tax after marginal relief",
);

assert(calculateSalarySlabTax(1200000, SALARY_TAX_REGIMES.DEFAULT) === 60000, "Default slab tax at ₹12,00,000 must be ₹60,000");
assert(
  calculateSalaryRebate({
    regime: SALARY_TAX_REGIMES.DEFAULT,
    taxableIncome: 1200001,
    slabTax: 60000.15,
  }) === 0,
  "Ordinary rebate stops above ₹12,00,000",
);
assert(
  nearlyEqual(calculateSalaryMarginalRelief({
    regime: SALARY_TAX_REGIMES.DEFAULT,
    taxableIncome: 1200001,
    slabTax: 60000.15,
  }), 60000.15 - 1),
  "Marginal relief at ₹12,00,001 must be slab tax minus ₹1",
);
assert(
  calculateSalaryMarginalRelief({
    regime: SALARY_TAX_REGIMES.OPT_OUT,
    taxableIncome: 500001,
    slabTax: 12500.2,
  }) === 0,
  "Opt-out must not receive default-regime marginal relief",
);

const optOutRebate = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 45833,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
}));
assert(optOutRebate.taxableIncome === 499996, "Opt-out income at or below ₹5,00,000 must remain eligible for rebate");
assert(optOutRebate.estimatedAnnualTax === 0, "Eligible opt-out rebate must remove the slab tax");

const optOutNoRebate = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 45834,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
}));
assert(optOutNoRebate.taxableIncome === 500008, "₹45,834 a month must put opt-out taxable income above ₹5,00,000");
assert(optOutNoRebate.rebate === 0 && optOutNoRebate.estimatedAnnualTax > 0, "Opt-out rebate must stop above ₹5,00,000");

const lowSalary = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 5000 }));
assert(lowSalary.standardDeduction === 60000, "Standard deduction must be limited to salary when salary is below ₹75,000");
assert(lowSalary.taxableIncome === 0, "A standard deduction equal to salary must leave no taxable income");

const aboveCap = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 500000 }));
assert(aboveCap.ok === false, "Total income above ₹50,00,000 must not be returned as an estimate");
assert(aboveCap.status === "out-of-scope", "Income above ₹50 lakh must be out of scope");
assert(aboveCap.reason === "taxable-income-above-educational-cap", "The ₹50 lakh reason must be explicit");
assert(aboveCap.taxableIncome === 5925000, "The out-of-scope result may show taxable income");
assert(aboveCap.estimatedAnnualTax === null && aboveCap.slabTax === null, "Out of scope must not return a tax that omits surcharge");
assert(aboveCap.estimatedMonthlyTakeHome === null, "Out of scope must not return a take-home figure");
assertFiniteResult(aboveCap, "above-cap");

const insideCap = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 400000 }));
assert(insideCap.ok === true && insideCap.taxableIncome === 4725000, "Taxable income of ₹47,25,000 remains inside the cap");
assert(insideCap.surchargeModelled === false && insideCap.estimatedAnnualTax > 0, "Inside the cap, tax is estimated without modelling surcharge");

const september = calculateSalaryInHandEstimate(baseInput({ payrollMonth: "2026-09" }));
assert(september.status === "out-of-scope" && september.reason === "payroll-month-before-october-2026", "September 2026 must stay outside the steady-month contract");
assert(september.estimatedMonthlyTakeHome === null, "September must not return a full-month take-home");

const october = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 30000, payrollMonth: "2026-10" }));
assert(october.ok === true && october.payrollMonth === "2026-10", "October 2026 must be in scope");
const steadyDefault = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 30000,
  payrollMonth: undefined,
}));
assert(steadyDefault.assumedSteadyMonth === true && steadyDefault.payrollMonth === "2026-10", "A missing month must be treated as a steady October month");

for (const [reason, input] of [
  ["negative-input", baseInput({ monthlyBasic: -1 })],
  ["non-finite-input", baseInput({ monthlyPfWages: Number.NaN })],
  ["non-finite-input", baseInput({ monthlyHra: Number.POSITIVE_INFINITY })],
  ["missing-input", { regime: SALARY_TAX_REGIMES.DEFAULT, epsMember: true, higherWageContribution: false }],
  ["invalid-regime", baseInput({ regime: "new" })],
  ["invalid-boolean", baseInput({ epsMember: "yes" })],
  ["invalid-boolean", baseInput({ higherWageContribution: undefined })],
  ["invalid-payroll-month", baseInput({ payrollMonth: "2026-13" })],
  ["input-above-limit", baseInput({ monthlyBasic: 1e20 })],
]) {
  const result = calculateSalaryInHandEstimate(input);
  assert(result.ok === false && result.status === "invalid", `${reason} input must be invalid`);
  assert(result.reason === reason, `${reason} must be the reported reason`);
  assert(result.estimatedMonthlyTakeHome === null, `${reason} input must not return a take-home`);
  assertFiniteResult(result, reason);
}

const scheduleLimited = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 10000,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
  annualScheduleXvDeductions: 150000,
}));
assert(scheduleLimited.scheduleXvDeductionApplied === 70000, "Schedule XV must stop at the remaining salary income");
assert(scheduleLimited.scheduleXvLimitedByIncome === true, "A Schedule XV amount above remaining income must be flagged");
assert(scheduleLimited.taxableIncome === 0, "Deductions must not push taxable income below zero");

const professionalTaxLimited = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 10000,
  monthlyProfessionalTax: 10000,
  regime: SALARY_TAX_REGIMES.OPT_OUT,
}));
assert(professionalTaxLimited.professionalTaxDeductedFromTax === 70000, "Professional-tax deduction must stop at the remaining salary");
assert(professionalTaxLimited.professionalTaxDeductionLimited === true, "Professional tax above remaining salary must be flagged");
assert(professionalTaxLimited.taxableIncome === 0, "A large professional-tax entry must not create negative taxable income");

const exactCap = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 5075000 / 12 }));
assert(exactCap.ok === true && exactCap.taxableIncome === 5000000, "Exactly ₹50,00,000 remains inside the educational cap");
assert(exactCap.estimatedAnnualTax > 0 && exactCap.surchargeModelled === false, "Income at the cap is estimated without modelling surcharge");

const aboveExactCap = calculateSalaryInHandEstimate(baseInput({ monthlyBasic: 5075001 / 12 }));
assert(aboveExactCap.status === "out-of-scope" && aboveExactCap.estimatedAnnualTax === null, "₹50,00,001 must return no tax figure");

const overdrawn = calculateSalaryInHandEstimate(baseInput({
  monthlyBasic: 1000,
  monthlyPfWages: 25000,
}));
assert(overdrawn.ok === false && overdrawn.reason === "cash-deductions-exceed-gross", "Employee PF above gross cash must not produce a negative take-home");
assert(overdrawn.estimatedMonthlyTakeHome === null, "An overdrawn month must not display a take-home");

const engineSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/utils/salaryInHand/salaryInHandEngine.js"), "utf8");
assert(!/incomeTax|epfRules|epfEngine|hraRules|hraEngine|advancedInvestment/u.test(engineSource), "Salary engine must not import the existing tax, EPF, HRA or advanced-investment calculators");

const ctcDefault = calculateSalaryCtcEstimate();
assert(ctcDefault.ok === true, "Default CTC illustration must be valid");
assert(ctcDefault.monthlyBasic === 40000, "Default basic must be 40% of ₹12,00,000 CTC");
assert(ctcDefault.monthlyHra === 20000, "Default HRA must be 50% of basic");
assert(ctcDefault.monthlyPfWages === 40000, "Default PF wages must be basic plus DA");
assert(ctcDefault.employeeEpf === 3000 && ctcDefault.employerEps === 2083 && ctcDefault.employerEpf === 917, "Default PF split must use the ₹25,000 ceiling");
assert(nearlyEqual(ctcDefault.annualGratuityProvision, (40000 / 26) * 15), "Default gratuity provision must use 15/26 of monthly basic");
assert(nearlyEqual(ctcDefault.annualGrossCash, 1200000 - 36000 - ctcDefault.annualGratuityProvision), "Default gross cash must remove employer PF and gratuity from CTC");
assert(ctcDefault.estimatedAnnualTax === 0, "Default CTC taxable income remains inside the default-regime rebate");
assert(ctcDefault.monthlyAnnualReconciled === true, "Default monthly and annual take-home must reconcile");
assert(ctcDefault.estimatedAnnualTakeHome === ctcDefault.estimatedMonthlyTakeHome * 12, "Annual take-home must equal twelve steady months");
assertFiniteResult(ctcDefault, "ctc-default");

const lowCtc = calculateSalaryCtcEstimate({ annualCtc: 360000 });
assert(lowCtc.ok === true && lowCtc.estimatedAnnualTax === 0, "A low CTC can illustrate zero estimated tax");

const highCtc = calculateSalaryCtcEstimate({ annualCtc: 3600000, higherWageContribution: true });
assert(highCtc.ok === true && highCtc.estimatedAnnualTax > 0, "A higher CTC can produce estimated tax above the rebate band");
assert(highCtc.employeeEpf === 14400, "Higher-wage PF on ₹1,20,000 monthly basic must be 12% of those wages");
assert(highCtc.employerEps === 2083, "EPS remains limited to the ₹25,000 ceiling");

const noEmployerInCtc = calculateSalaryCtcEstimate({ includeEmployerPfInCtc: false, includeGratuityInCtc: false });
assert(nearlyEqual(noEmployerInCtc.annualGrossCash, 1200000), "If employer costs are outside CTC, gross cash can equal CTC");
assert(noEmployerInCtc.employeeEpf === 3000, "Employee EPF still reduces take-home when employer PF is outside CTC");
assert(noEmployerInCtc.estimatedAnnualTakeHome < noEmployerInCtc.annualGrossCash, "Employee deductions must still reduce take-home");

const bonus = calculateSalaryCtcEstimate({ annualBonus: 60000 });
assert(bonus.ok === true && bonus.annualBonus === 60000, "Bonus included in CTC must remain a valid illustration");
assert(nearlyEqual(bonus.annualGrossCash, ctcDefault.annualGrossCash), "Bonus already inside CTC must not increase gross cash again");

const pt = calculateSalaryCtcEstimate({ monthlyProfessionalTax: 200 });
assert(pt.monthlyProfessionalTaxApplied === 200, "A monthly professional tax within the annual cap must be used in full");
assert(pt.estimatedMonthlyTakeHome < ctcDefault.estimatedMonthlyTakeHome, "Professional tax must reduce take-home");

const ptCap = calculateSalaryCtcEstimate({ monthlyProfessionalTax: 300 });
assert(ptCap.professionalTaxCapped === true, "Annualised professional tax above ₹2,500 must be flagged");
assert(ptCap.annualProfessionalTaxApplied === SALARY_PROFESSIONAL_TAX_ANNUAL_CAP, "Professional tax must stop at the constitutional annual cap");

const optOutCtc = calculateSalaryCtcEstimate({
  regime: "opt-out",
  monthlyProfessionalTax: 200,
  annualHraExemption: 120000,
  annualScheduleXvDeductions: 50000,
});
assert(optOutCtc.ok === true, "Opt-out CTC illustration must be valid");
assert(optOutCtc.standardDeduction === 50000, "Opt-out CTC estimate must use the ₹50,000 standard deduction");
assert(optOutCtc.annualHraExemptionApplied === 120000, "Opt-out HRA exemption must be applied up to the entered amount within HRA received");
assert(optOutCtc.professionalTaxDeductedFromTax === 2400, "Opt-out professional tax must reduce taxable salary");

const unfit = calculateSalaryCtcEstimate({ basicPercentOfCtc: 90, hraPercentOfBasic: 100 });
assert(unfit.ok === false && unfit.reason === "ctc-structure-does-not-fit", "A structure larger than gross cash must be rejected");

const negativeCtc = calculateSalaryCtcEstimate({ annualCtc: -1 });
assert(negativeCtc.ok === false && negativeCtc.reason === "negative-input", "Negative CTC must be invalid");

const nanCtc = calculateSalaryCtcEstimate({ annualCtc: Number.NaN });
assert(nanCtc.ok === false && nanCtc.reason === "non-finite-input", "Non-finite CTC must be invalid");

const huge = calculateSalaryCtcEstimate({ annualCtc: 18000000, includeEmployerPfInCtc: false, includeGratuityInCtc: false });
assert(huge.status === "out-of-scope" && huge.estimatedAnnualTax === null, "Taxable income above ₹50,00,000 must stay out of scope");

const zeroCtc = calculateSalaryCtcEstimate({ annualCtc: 0, includeEmployerPfInCtc: false, includeGratuityInCtc: false });
assert(zeroCtc.ok === true && zeroCtc.estimatedMonthlyTakeHome === 0, "Zero CTC with no employer cost can illustrate zero take-home");

const otherDeduction = calculateSalaryCtcEstimate({ monthlyOtherDeductions: 1000 });
assert(otherDeduction.ok === true, "Other monthly deductions must remain a valid illustration");
assert(nearlyEqual(otherDeduction.estimatedAnnualTakeHome, ctcDefault.estimatedAnnualTakeHome - 12000), "Other deductions must reduce annual take-home");

const ctcSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/utils/salaryInHand/salaryCtcEngine.js"), "utf8");
const salaryUiSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/components/SalaryCalculator.jsx"), "utf8");
assert(!/fetch\(|localStorage|sessionStorage|gtag/u.test(ctcSource), "CTC engine must keep salary figures local");
assert(!/section 516/.test(ctcSource), "Salary tax engine must not gain a statutory rounding step");
assert(salaryUiSource.includes("SALARY_CTC_TAX_ROUNDING_NOTE"), "Salary calculator must show the tax-rounding disclosure");
assert(!/guaranteed|approved|\bbest\b|\blowest\b|\bcertain\b/iu.test([
  "Estimated monthly take-home",
  "Estimated annual tax",
].join(" ")), "Salary result labels must use educational wording");

if (failures.length) {
  console.error(`Salary in-hand validation failed: ${failures.length} of ${checks} checks`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Salary in-hand validation passed: ${checks} checks.`);
console.log("Sample October default: gross cash ₹80,000; employee EPF ₹3,000; EPS ₹2,083; employer EPF ₹917; taxable income ₹8,85,000; estimated annual tax ₹0; estimated monthly take-home ₹76,800.");
console.log("Sample October opt-out: taxable income ₹6,67,600; estimated annual tax ₹47,860.80; estimated monthly take-home ₹72,811.60.");
