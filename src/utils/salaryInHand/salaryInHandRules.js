/**
 * FOINWI educational salary / take-home rules.
 * Tax year 2026-27 under the Income-tax Act, 2025, as amended by the
 * Finance Act, 2026. Steady monthly payroll from October 2026.
 *
 * This module documents statutory references for the estimator. It does
 * not calculate. The engine must not import the income-tax, EPF, or HRA
 * calculators: those modules are pinned to other labels or, for EPF, to
 * the superseded ₹15,000 ceiling.
 *
 * Statutory frame used here:
 * - Income-tax Act, 2025, section 202(1) default slabs and section 202(4)
 *   opt-out. Opt-out rates for a resident individual below 60: Finance Act,
 *   2026, First Schedule, Part I-B, Paragraph A(I).
 *   https://egazette.gov.in/WriteReadData/2026/271439.pdf
 * - Standard deduction: section 19(1), table item 2. ₹75,000 in the default
 *   regime and ₹50,000 on opt-out, limited to salary.
 * - Professional tax: section 19(1), table item 1. Section 202(2)(a)(iv)
 *   removes that deduction in the default regime. The cash deduction can
 *   still reduce take-home.
 * - Rebate and marginal relief: section 156(1), 156(2)(a) and 156(2)(b).
 * - Health and Education Cess: 4% of income-tax for the tax year beginning
 *   1 April 2026, Finance Act, 2026. Surcharge is not modelled. Total income
 *   above ₹50,00,000 is outside this estimate.
 * - HRA exemption: Schedule III, table item 11, removed in the default
 *   regime by section 202(2)(a)(i). Opt-out uses only a visitor-entered
 *   amount, capped at HRA received.
 * - Section 123 and Schedule XV: aggregate cap ₹1,50,000. Not available
 *   under section 202. Employee PF is paragraph 1(f) of Schedule XV, but
 *   this estimator does not add it automatically.
 *   https://www.incometaxindia.gov.in/w/schedule-xv-3
 * - PF ceiling: S.O. 5109(E), 17 September 2026, ₹25,000 per month for
 *   Chapter III of the Code on Social Security, 2020.
 *   https://www.labour.gov.in/static/uploads/2026/09/2b0f1dbbd3769fc388416186ec145328.pdf
 * - October payroll: the notification is in force for the whole month.
 *   PIB release PRID 2314111, 23 September 2026: monthly ceiling is ₹25,000
 *   or actual wages, whichever is lower, and EPS where applicable is 8.33%
 *   of wages up to ₹25,000.
 *   https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314111
 * - Rounding: nearest rupee, fifty paise or more upward. Employer EPF is
 *   the rounded 12% employer share minus rounded EPS. This matches the
 *   EPFO contribution-rate sheet and the ₹2,083 / ₹917 split at
 *   ₹25,000. Do not round 3.67% on its own.
 *
 * Wage input assumption, v1:
 * Monthly PF wages are entered by the visitor. Section 2(88) of the Code
 * describes wages, including the allowance add-back, but this estimator
 * does not reconstruct that definition and does not treat Basic + DA as
 * PF wages.
 *
 * Not modelled: September 2026 day-count, 10% establishments, international
 * workers, EPS exit at age 58, EDLI, administrative charges, the Central
 * Government EPS contribution, surcharge, senior-citizen slabs, other
 * income, and section 392 employer TDS.
 */

export const SALARY_PERIOD = Object.freeze({
  taxYear: "2026-27",
  label: "Tax year 2026-27",
  steadyPayrollFrom: "2026-10",
});

export const SALARY_TAX_REGIMES = Object.freeze({
  DEFAULT: "default",
  OPT_OUT: "opt-out",
});

export const SALARY_ESTIMATE_STATUS = Object.freeze({
  ESTIMATED: "estimated",
  INVALID: "invalid",
  OUT_OF_SCOPE: "out-of-scope",
});

export const SALARY_PF_WAGE_CEILING = 25000;
export const SALARY_PF_WAGE_CEILING_NOTIFICATION = "S.O. 5109(E), 17 September 2026";
export const SALARY_EMPLOYEE_RATE_NUMERATOR = 12;
export const SALARY_EMPLOYEE_RATE_DENOMINATOR = 100;
export const SALARY_EPS_RATE_NUMERATOR = 833;
export const SALARY_EPS_RATE_DENOMINATOR = 10000;

export const SALARY_DEFAULT_STANDARD_DEDUCTION = 75000;
export const SALARY_OPT_OUT_STANDARD_DEDUCTION = 50000;
export const SALARY_HEALTH_AND_EDUCATION_CESS_RATE = 0.04;
export const SALARY_EDUCATIONAL_INCOME_CAP = 5000000;
export const SALARY_SCHEDULE_XV_CAP = 150000;

export const SALARY_DEFAULT_REBATE = Object.freeze({
  maxTaxableIncome: 1200000,
  maxRebate: 60000,
});

export const SALARY_OPT_OUT_REBATE = Object.freeze({
  maxTaxableIncome: 500000,
  maxRebate: 12500,
});

/** Product input ceiling for one monthly money field. Not a statutory wage limit. */
export const SALARY_MAX_MONTHLY_INPUT = 10000000;

export const SALARY_MONTHS_IN_YEAR = 12;

/**
 * Default regime bands. The first band includes ₹0. Later bands are
 * exclusive of `from` and inclusive of `to`.
 */
export const SALARY_DEFAULT_SLABS = Object.freeze([
  Object.freeze({ from: 0, to: 400000, rate: 0 }),
  Object.freeze({ from: 400000, to: 800000, rate: 0.05 }),
  Object.freeze({ from: 800000, to: 1200000, rate: 0.1 }),
  Object.freeze({ from: 1200000, to: 1600000, rate: 0.15 }),
  Object.freeze({ from: 1600000, to: 2000000, rate: 0.2 }),
  Object.freeze({ from: 2000000, to: 2400000, rate: 0.25 }),
  Object.freeze({ from: 2400000, to: Number.POSITIVE_INFINITY, rate: 0.3 }),
]);

/** Opt-out bands for a resident individual below 60. */
export const SALARY_OPT_OUT_SLABS_BELOW_60 = Object.freeze([
  Object.freeze({ from: 0, to: 250000, rate: 0 }),
  Object.freeze({ from: 250000, to: 500000, rate: 0.05 }),
  Object.freeze({ from: 500000, to: 1000000, rate: 0.2 }),
  Object.freeze({ from: 1000000, to: Number.POSITIVE_INFINITY, rate: 0.3 }),
]);

export const SALARY_TITLE = "Salary / take-home illustration";

export const SALARY_SCOPE_NOTE =
  "Educational illustration for one steady payroll month from October 2026 in tax year 2026-27. Estimated monthly take-home can differ from employer payroll and from tax deducted under section 392. It is not a payslip or personalised tax advice.";

export const SALARY_PF_WAGE_NOTE =
  "Enter monthly PF wages from the payslip or wage register. This illustration does not treat Basic plus DA as PF wages, and it does not apply the section 2(88) allowance add-back.";

export const SALARY_EMPLOYER_COST_NOTE =
  "Employer EPF and EPS are employer cost. They are not added to gross cash and they are not deducted from estimated take-home.";

export const SALARY_REGIME_NOTE =
  "The default regime is section 202(1). Opt-out uses Finance Act, 2026, First Schedule, Part I-B, Paragraph A, for a resident individual below 60. This illustration can show a lower estimated tax. It does not choose a regime.";

export const SALARY_OUT_OF_SCOPE_NOTE =
  "Total income above ₹50,00,000 is outside this illustration because surcharge is not modelled. No estimated tax or take-home is returned in that case.";

export const SALARY_GROSS_CASH_LABEL = "Monthly gross cash";
export const SALARY_TAXABLE_INCOME_LABEL = "Taxable income";
export const SALARY_ANNUAL_TAX_LABEL = "Estimated annual tax";
export const SALARY_MONTHLY_TAX_LABEL = "Estimated monthly tax";
export const SALARY_TAKE_HOME_LABEL = "Estimated monthly take-home";
export const SALARY_EMPLOYEE_EPF_LABEL = "Employee EPF";
export const SALARY_EMPLOYER_EPF_LABEL = "Employer EPF";
export const SALARY_EMPLOYER_EPS_LABEL = "Employer EPS";
export const SALARY_PF_WAGE_LABEL = "Monthly PF wages";

export function getSalarySlabs(regime) {
  return regime === SALARY_TAX_REGIMES.OPT_OUT
    ? SALARY_OPT_OUT_SLABS_BELOW_60
    : SALARY_DEFAULT_SLABS;
}

export function getSalaryStandardDeductionCap(regime) {
  return regime === SALARY_TAX_REGIMES.OPT_OUT
    ? SALARY_OPT_OUT_STANDARD_DEDUCTION
    : SALARY_DEFAULT_STANDARD_DEDUCTION;
}

export function getSalaryRebateRule(regime) {
  return regime === SALARY_TAX_REGIMES.OPT_OUT
    ? SALARY_OPT_OUT_REBATE
    : SALARY_DEFAULT_REBATE;
}
