/**
 * FOINWI educational rules for an advanced investment illustration.
 *
 * The illustration can combine an initial lump sum with a monthly SIP.
 * Lump-sum growth compounds once a year. SIP contributions are made at
 * the beginning of each month and use the nominal monthly rate
 * (illustrative annual return ÷ 12 ÷ 100). The monthly SIP may step up
 * after each completed 12 months. Inflation adjustment restates the
 * illustrated future value in today's purchasing power.
 *
 * Not a prediction, product selection, or promise of future performance.
 */

export const ADVANCED_INVESTMENT_TITLE = "Illustrative advanced investment estimate";

export const ADVANCED_INVESTMENT_DESCRIPTION =
  "This illustration estimates how a lump sum and a monthly SIP may grow under the return, step-up, and inflation assumptions you enter. It is educational only.";

export const ADVANCED_INVESTMENT_LUMP_SUM_LABEL = "Initial lump sum";
export const ADVANCED_INVESTMENT_SIP_LABEL = "Monthly SIP";
export const ADVANCED_INVESTMENT_RETURN_LABEL = "Illustrative annual return (%)";
export const ADVANCED_INVESTMENT_YEARS_LABEL = "Investment period (years)";
export const ADVANCED_INVESTMENT_STEP_UP_LABEL = "Annual SIP step-up (%)";
export const ADVANCED_INVESTMENT_INFLATION_LABEL = "Illustrative annual inflation (%)";

export const ADVANCED_INVESTMENT_FUTURE_VALUE_LABEL = "Illustrative future value";
export const ADVANCED_INVESTMENT_LUMP_SUM_FUTURE_VALUE_LABEL = "Illustrative lump-sum future value";
export const ADVANCED_INVESTMENT_SIP_FUTURE_VALUE_LABEL = "Illustrative SIP future value";
export const ADVANCED_INVESTMENT_INVESTED_LABEL = "Nominal contributions";
export const ADVANCED_INVESTMENT_GAIN_LABEL = "Illustrative nominal gain";
export const ADVANCED_INVESTMENT_INFLATION_ADJUSTED_LABEL =
  "Terminal value in today's purchasing power";
export const ADVANCED_INVESTMENT_YEAR_GROWTH_LABEL = "Illustrative nominal growth during the year";

export const ADVANCED_INVESTMENT_LUMP_SUM_NOTE =
  "The initial lump sum is compounded once per year at the illustrative annual return you enter. It is not compounded monthly.";

export const ADVANCED_INVESTMENT_SIP_NOTE =
  "SIP contributions are illustrated at the beginning of each month. The monthly rate is the illustrative annual return divided by 12. The result is an illustration, not an assured return. A calculator that uses an effective monthly rate can produce a different result.";

export const ADVANCED_INVESTMENT_STEP_UP_NOTE =
  "After each completed 12 months, the monthly SIP may increase by the step-up rate, applied to the previous monthly amount. The first 12 contributions stay at the starting monthly amount. A zero step-up leaves the monthly amount unchanged.";

export const ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE =
  "Extreme illustrative return rates, large monthly SIP contributions, and high annual step-ups can generate extraordinarily large hypothetical values. These are educational illustrations. They are not predictions or promised outcomes.";

export const ADVANCED_INVESTMENT_INVESTED_NOTE =
  "Total invested is the sum of nominal contributions: the initial lump sum plus each monthly SIP amount in the rupees contributed that month.";

export const ADVANCED_INVESTMENT_GAIN_NOTE =
  "Estimated gain is the nominal future value minus nominal contributions.";

export const ADVANCED_INVESTMENT_INFLATION_NOTE =
  "The purchasing-power value is the terminal future corpus discounted by the inflation rate you enter. It divides that nominal future value by cumulative inflation and expresses it in today's purchasing power. Purchasing-power value minus nominal contributions is not real profit.";

export const ADVANCED_INVESTMENT_SCHEDULE_NOTE =
  "Each year shows the opening balance, the nominal SIP contributions made that year, illustrative nominal growth, and the closing balance. The next year opens at the previous closing balance.";

export const ADVANCED_INVESTMENT_PRECISION_NOTE =
  "This estimate keeps full calculation precision. It does not round intermediate or final results.";

export const ADVANCED_INVESTMENT_DISPLAY_NOTE =
  "Amounts on this screen are shown in whole rupees for easier reading. The illustration itself keeps full calculation precision.";

export const ADVANCED_INVESTMENT_BEGINNER_TITLE = "How to read this illustration";

export const ADVANCED_INVESTMENT_BEGINNER_POINTS = Object.freeze([
  "The initial lump sum is the amount illustrated as invested once, at the start.",
  "The monthly SIP is an amount added at the beginning of each month.",
  "The annual step-up may raise that monthly amount after every 12 contributions. The first 12 contributions stay at the monthly amount you enter.",
  "The return and inflation figures are assumptions you choose for this illustration. They are not a suggested rate.",
  "Nominal contributions add the rupee amounts put in. Illustrative nominal gain is the illustrated future value minus those contributions.",
  "The purchasing-power value restates the final illustrated amount in today's rupees, using the inflation rate you enter. It is not a profit figure.",
]);

export const ADVANCED_INVESTMENT_CHART_TITLE = "Illustrated balance after each year";

export const ADVANCED_INVESTMENT_CHART_NOTE =
  "The solid line is the nominal closing balance. The dashed line restates each year-end balance in today's purchasing power. When the inflation assumption is zero, the lines match.";

export const ADVANCED_INVESTMENT_TABLE_TITLE = "Year-by-year illustration";

export const ADVANCED_INVESTMENT_SCOPE_NOTE =
  "This is an educational illustration under constant assumptions. It is not a prediction and it does not promise a future result.";

export const ADVANCED_INVESTMENT_STARTING_VALUE_NOTE =
  "Starting values are only a place to begin this illustration. They are not a suggested return, step-up, or inflation assumption.";

export const ADVANCED_INVESTMENT_LIMIT_NOTE =
  "These are illustration limits. A zero lump sum illustrates SIP contributions on their own. A zero monthly SIP illustrates a lump sum on its own. Zero return, zero step-up, and zero inflation can be entered.";

export const ADVANCED_INVESTMENT_ZERO_RETURN_NOTE =
  "A zero return illustrates contributions with no growth. It is not a forecast that the return will be zero.";

export const ADVANCED_INVESTMENT_STORY =
  "This illustration combines one lump sum, compounded once each year, with monthly SIP contributions made at the beginning of each month. After every completed 12 months, the monthly SIP may increase by the step-up rate you enter. Total invested counts nominal contributions. Estimated gain is the nominal future value minus those nominal contributions. The purchasing-power figure discounts only the terminal future corpus by the inflation rate you enter and restates it in today's purchasing power. Purchasing-power value minus nominal contributions is not real profit. Changing the assumptions changes the estimate. Actual results can differ.";

export const ADVANCED_INVESTMENT_LUMP_SUM_FORMULA =
  "Lump-sum future value = Initial lump sum × (1 + annual return)^years";

export const ADVANCED_INVESTMENT_SIP_FORMULA =
  "Level SIP future value = Monthly SIP × [((1 + r)^n - 1) / r] × (1 + r), where r = annual return / 12 / 100 and n = years × 12. When r is 0, the future value is Monthly SIP × n.";

export const ADVANCED_INVESTMENT_STEP_UP_FORMULA =
  "After every completed 12 months, monthly SIP becomes the previous monthly SIP × (1 + annual step-up). Each year's beginning-of-month contributions compound monthly until the end of the illustration.";

export const ADVANCED_INVESTMENT_INFLATION_FORMULA =
  "Value in today's purchasing power = Illustrated future value / (1 + annual inflation)^years";

export const ADVANCED_INVESTMENT_DEFAULTS = Object.freeze({
  lumpSum: 500000,
  monthlySip: 10000,
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 10,
  inflationPercent: 6,
});

export const ADVANCED_INVESTMENT_INPUT_LIMITS = Object.freeze({
  lumpSum: Object.freeze({ min: 0, max: 10000000, step: 10000 }),
  monthlySip: Object.freeze({ min: 0, max: 1000000, step: 500 }),
  annualReturnPercent: Object.freeze({ min: 0, max: 30, step: 0.5 }),
  years: Object.freeze({ min: 1, max: 40, step: 1 }),
  annualStepUpPercent: Object.freeze({ min: 0, max: 50, step: 1 }),
  inflationPercent: Object.freeze({ min: 0, max: 15, step: 0.5 }),
});

export const ADVANCED_INVESTMENT_INVALID_INPUT = "invalid-numeric-input";
export const ADVANCED_INVESTMENT_INVALID_RANGE = "invalid-range";
export const ADVANCED_INVESTMENT_INVALID_YEARS = "invalid-years";
export const ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW = "numerical-overflow";

export const ADVANCED_INVESTMENT_INPUT_SHAPE_MESSAGE =
  "Illustration inputs must be provided as an object of finite numbers.";

export const ADVANCED_INVESTMENT_OVERFLOW_MESSAGE =
  "This combination of assumptions produced a non-finite estimate. A shorter period or a lower rate may keep the illustration finite.";

export function formatAdvancedInvestmentNumberError(label) {
  return `Enter a finite number for ${label}.`;
}

export function formatAdvancedInvestmentRangeError(label, min, max) {
  return `${label} must be from ${min} to ${max} for this illustration.`;
}

export function formatAdvancedInvestmentYearsError(min, max) {
  return `Investment period must be a whole number of years from ${min} to ${max} for this illustration.`;
}
