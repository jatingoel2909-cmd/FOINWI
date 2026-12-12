/**
 * FOINWI educational CTC-to-in-hand assumptions.
 *
 * CTC is not a statutory salary figure. Employer PF, a gratuity provision,
 * and similar items can sit inside CTC without being monthly cash pay.
 * Those inclusions are configurable payroll assumptions, not a single
 * official CTC formula.
 *
 * Statutory frame reused from the recovered salary engine:
 * - Tax year 2026-27, Income-tax Act, 2025, as amended by the Finance Act, 2026
 * - PF wage ceiling ₹25,000: S.O. 5109(E), 17 September 2026
 * - Professional tax cash deduction is visitor-entered; Article 276(2)
 *   caps the annual amount at ₹2,500
 * - Gratuity under the Code on Social Security, 2020 is 15 days' wages
 *   for each completed year. A CTC provision using that fraction is an
 *   employer illustration, not a monthly cash deduction.
 */

export const SALARY_CTC_TITLE = "India salary / CTC to in-hand illustration";

export const SALARY_CTC_DESCRIPTION =
  "This illustration estimates monthly and annual take-home pay from an annual CTC and the payroll assumptions you enter. It is educational only.";

export const SALARY_CTC_PERIOD_LABEL = "Tax year 2026-27 · steady payroll from October 2026";

export const SALARY_CTC_DEFAULTS = Object.freeze({
  annualCtc: 1200000,
  basicPercentOfCtc: 40,
  monthlyDearnessAllowance: 0,
  hraPercentOfBasic: 50,
  annualBonus: 0,
  monthlyProfessionalTax: 0,
  monthlyOtherDeductions: 0,
  includeEmployerPfInCtc: true,
  includeGratuityInCtc: true,
  epsMember: true,
  higherWageContribution: false,
  annualHraExemption: 0,
  annualScheduleXvDeductions: 0,
});

export const SALARY_CTC_LIMITS = Object.freeze({
  annualCtc: Object.freeze({ min: 0, max: 20000000, step: 10000 }),
  basicPercentOfCtc: Object.freeze({ min: 1, max: 90, step: 1 }),
  monthlyDearnessAllowance: Object.freeze({ min: 0, max: 1000000, step: 500 }),
  hraPercentOfBasic: Object.freeze({ min: 0, max: 100, step: 1 }),
  annualBonus: Object.freeze({ min: 0, max: 20000000, step: 1000 }),
  monthlyProfessionalTax: Object.freeze({ min: 0, max: 2500, step: 10 }),
  monthlyOtherDeductions: Object.freeze({ min: 0, max: 1000000, step: 100 }),
  annualHraExemption: Object.freeze({ min: 0, max: 20000000, step: 1000 }),
  annualScheduleXvDeductions: Object.freeze({ min: 0, max: 150000, step: 1000 }),
});

export const SALARY_GRATUITY_DAYS = 15;
export const SALARY_GRATUITY_MONTH_DIVISOR = 26;
export const SALARY_PROFESSIONAL_TAX_ANNUAL_CAP = 2500;

export const SALARY_CTC_ASSUMPTION_NOTE =
  "Basic pay is illustrated as a percentage of annual CTC. HRA is illustrated as a percentage of basic pay. Remaining gross cash is shown as other allowances. These are payroll assumptions, not a required salary structure.";

export const SALARY_CTC_PF_NOTE =
  "PF wages are illustrated as monthly basic plus dearness allowance. The statutory contribution wage is limited to ₹25,000 unless a higher-wage contribution is selected. This illustration does not reconstruct the section 2(88) wage definition.";

export const SALARY_CTC_EMPLOYER_NOTE =
  "Employer EPF, EPS and any gratuity provision are employer cost. They can reduce gross cash when included in CTC. They are not deducted again from estimated take-home.";

export const SALARY_CTC_TAX_NOTE =
  "Estimated monthly tax is estimated annual tax divided by 12. It is not the exact monthly tax an employer may deduct under section 392.";

export const SALARY_CTC_PT_NOTE =
  "Professional tax varies by State. Enter the monthly amount from the payslip. Article 276(2) of the Constitution caps the annual amount at ₹2,500. A larger annualised entry is limited to that cap in this illustration.";

export const SALARY_CTC_BONUS_NOTE =
  "Annual bonus is treated as cash salary already included in CTC and is spread evenly across 12 months. Actual payroll may pay bonus in selected months. Statutory bonus eligibility is not decided here.";

export const SALARY_CTC_GRATUITY_NOTE =
  "When a gratuity provision is included in CTC, this illustration uses 15/26 of monthly basic plus dearness allowance for one year, then divides that amount by 12. Gratuity is not deducted from monthly take-home.";

export const SALARY_CTC_SCOPE_NOTE =
  "Educational illustration for a resident individual below 60 in tax year 2026-27. Surcharge, senior-citizen slabs, ESI, EDLI, administrative charges, other income, and section 392 employer TDS are not modelled. Taxable income above ₹50,00,000 is outside this estimate.";

export const SALARY_CTC_STARTING_NOTE =
  "Starting values are only a place to begin this illustration. They are not a suggested CTC, salary structure, or tax regime.";
