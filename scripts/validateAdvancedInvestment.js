/* global process */
/**
 * Mathematical validation for the advanced investment illustration.
 *
 * SIP and lumpsum expectations are transcribed from the existing
 * calculators and checked against those source expressions. The React
 * components are not imported or modified.
 *
 * Numerical-overflow limitation: the engine returns numerical-overflow only
 * after approved inputs have already produced a non-finite result. At the
 * approved maxima, an independent lump-sum formula and an independent SIP
 * month loop both stay finite. This script checks that the guard is present
 * and that the approved maximum does not enter the branch. It does not claim
 * the branch was exercised.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_CALCULATORS } from "../src/data/calculators.js";
import {
  calculateAdvancedInvestmentEstimate,
  levelSipFutureValue,
  lumpSumFutureValue,
  nominalMonthlyRate,
  stepUpSipFutureValue,
} from "../src/utils/advancedInvestment/advancedInvestmentEngine.js";
import {
  ADVANCED_INVESTMENT_BEGINNER_POINTS,
  ADVANCED_INVESTMENT_BEGINNER_TITLE,
  ADVANCED_INVESTMENT_CHART_NOTE,
  ADVANCED_INVESTMENT_CHART_TITLE,
  ADVANCED_INVESTMENT_DEFAULTS,
  ADVANCED_INVESTMENT_DESCRIPTION,
  ADVANCED_INVESTMENT_DISPLAY_NOTE,
  ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE,
  ADVANCED_INVESTMENT_GAIN_LABEL,
  ADVANCED_INVESTMENT_GAIN_NOTE,
  ADVANCED_INVESTMENT_INFLATION_ADJUSTED_LABEL,
  ADVANCED_INVESTMENT_INFLATION_FORMULA,
  ADVANCED_INVESTMENT_INFLATION_NOTE,
  ADVANCED_INVESTMENT_INVESTED_LABEL,
  ADVANCED_INVESTMENT_INVESTED_NOTE,
  ADVANCED_INVESTMENT_INPUT_LIMITS,
  ADVANCED_INVESTMENT_INVALID_INPUT,
  ADVANCED_INVESTMENT_INVALID_RANGE,
  ADVANCED_INVESTMENT_INVALID_YEARS,
  ADVANCED_INVESTMENT_LIMIT_NOTE,
  ADVANCED_INVESTMENT_LUMP_SUM_FORMULA,
  ADVANCED_INVESTMENT_LUMP_SUM_NOTE,
  ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW,
  ADVANCED_INVESTMENT_PRECISION_NOTE,
  ADVANCED_INVESTMENT_SCOPE_NOTE,
  ADVANCED_INVESTMENT_SIP_FORMULA,
  ADVANCED_INVESTMENT_SIP_NOTE,
  ADVANCED_INVESTMENT_STARTING_VALUE_NOTE,
  ADVANCED_INVESTMENT_STEP_UP_FORMULA,
  ADVANCED_INVESTMENT_STEP_UP_NOTE,
  ADVANCED_INVESTMENT_STORY,
  ADVANCED_INVESTMENT_TABLE_TITLE,
  ADVANCED_INVESTMENT_TITLE,
  ADVANCED_INVESTMENT_ZERO_RETURN_NOTE,
  formatAdvancedInvestmentYearsError,
} from "../src/utils/advancedInvestment/advancedInvestmentRules.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let checks = 0;
const comparisons = [];

function assert(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

function assertExact(actual, expected, label) {
  const difference = actual - expected;
  comparisons.push({ label, expected, actual, difference });
  assert(
    actual === expected,
    `${label}: expected ${expected}, engine ${actual}, difference ${difference}`,
  );
}

function assertClose(actual, expected, label, relative = 1e-9) {
  const difference = actual - expected;
  const scale = Math.max(1, Math.abs(actual), Math.abs(expected));
  const relativeDifference = Math.abs(difference) / scale;
  comparisons.push({ label, expected, actual, difference, relativeDifference });
  assert(
    relativeDifference <= relative,
    `${label}: expected ${expected}, engine ${actual}, difference ${difference}, relative ${relativeDifference}`,
  );
}

function referenceSipFutureValue(monthly, annualRate, years) {
  const months = years * 12;
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return monthly * months;
  return (
    monthly *
    (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate))
  );
}

function referenceLumpsumFutureValue(amount, annualRate, years) {
  const rate = annualRate / 100;
  return amount * Math.pow(1 + rate, years);
}

function referencePurchasingPower(nominal, inflationPercent, years) {
  return nominal / Math.pow(1 + inflationPercent / 100, years);
}

function referenceStepUpSimulation(monthly, annualReturn, stepUpPercent, years) {
  const monthlyRate = annualReturn / 12 / 100;
  const stepUp = stepUpPercent / 100;
  let balance = 0;
  const months = years * 12;
  for (let month = 0; month < months; month += 1) {
    const yearIndex = Math.floor(month / 12);
    const payment = monthly * Math.pow(1 + stepUp, yearIndex);
    balance += payment;
    balance *= 1 + monthlyRate;
  }
  return balance;
}

function illustrate(overrides = {}) {
  return calculateAdvancedInvestmentEstimate({
    lumpSum: 0,
    monthlySip: 0,
    annualReturnPercent: 0,
    years: 1,
    annualStepUpPercent: 0,
    inflationPercent: 0,
    ...overrides,
  });
}

function assertReconciliation(result, label) {
  assert(result.valid, `${label} must be valid`);
  const schedule = result.yearlySchedule;
  const inputs = result.assumptions.inputs;
  assert(schedule.length === inputs.years, `${label} schedule length`);
  assert(result.totalMonths === inputs.years * 12, `${label} total months`);

  let contributed = 0;
  let growth = 0;
  let maxIdentityGap = 0;

  schedule.forEach((row, index) => {
    contributed += row.sipContributed;
    growth += row.estimatedGrowth;
    assert(row.year === index + 1, `${label} year number ${index + 1}`);
    assertExact(row.cumulativeSipContributed, contributed, `${label} cumulative SIP year ${row.year}`);
    assertExact(
      row.cumulativeInvested,
      inputs.lumpSum + contributed,
      `${label} cumulative invested year ${row.year}`,
    );
    assertExact(
      row.estimatedGrowth,
      row.closingBalance - row.openingBalance - row.sipContributed,
      `${label} growth identity year ${row.year}`,
    );
    assertExact(
      row.lumpSumGrowth,
      row.lumpSumClosing - row.lumpSumOpening,
      `${label} lump growth identity year ${row.year}`,
    );
    assertExact(
      row.sipGrowth,
      row.sipClosing - row.sipOpening - row.sipContributed,
      `${label} SIP growth identity year ${row.year}`,
    );
    assertExact(
      row.lumpSumClosing,
      referenceLumpsumFutureValue(inputs.lumpSum, inputs.annualReturnPercent, row.year),
      `${label} annual lump closing year ${row.year}`,
    );
    assertExact(
      row.closingBalanceInTodaysPurchasingPower,
      referencePurchasingPower(row.closingBalance, inputs.inflationPercent, row.year),
      `${label} purchasing power year ${row.year}`,
    );

    const rebuilt = row.openingBalance + row.sipContributed + row.estimatedGrowth;
    const gap = Math.abs(rebuilt - row.closingBalance);
    const scale = Math.max(1, Math.abs(row.closingBalance), Math.abs(rebuilt));
    maxIdentityGap = Math.max(maxIdentityGap, gap / scale);
    assert(gap / scale <= 1e-9, `${label} year ${row.year} closing reconciliation gap ${gap}`);

    if (index === 0) {
      assertExact(row.openingBalance, inputs.lumpSum, `${label} opening balance`);
      assertExact(row.sipOpening, 0, `${label} opening SIP ledger`);
      assertExact(row.sipMonthlyAmount, inputs.monthlySip, `${label} first-year SIP amount`);
      assertExact(row.sipContributed, inputs.monthlySip * 12, `${label} first-year SIP contributions`);
    } else {
      assertExact(
        row.openingBalance,
        schedule[index - 1].closingBalance,
        `${label} opening links to prior closing year ${row.year}`,
      );
      assertExact(
        row.lumpSumOpening,
        schedule[index - 1].lumpSumClosing,
        `${label} lump ledger links year ${row.year}`,
      );
      assertExact(
        row.sipOpening,
        schedule[index - 1].sipClosing,
        `${label} SIP ledger links year ${row.year}`,
      );
    }
  });

  const last = schedule[schedule.length - 1];
  assertExact(result.futureValue, last.closingBalance, `${label} future value is final closing`);
  assertExact(result.lumpSumFutureValue, last.lumpSumClosing, `${label} lump future value`);
  assertExact(result.sipFutureValue, last.sipClosing, `${label} SIP future value`);
  assertExact(result.totalSipInvested, last.cumulativeSipContributed, `${label} SIP invested`);
  assertExact(result.totalInvested, last.cumulativeInvested, `${label} total invested`);
  assertExact(
    result.inflationAdjustedValue,
    last.closingBalanceInTodaysPurchasingPower,
    `${label} purchasing power is final year`,
  );
  assertExact(
    result.estimatedGain,
    result.futureValue - result.totalInvested,
    `${label} illustrative gain`,
  );
  assertExact(
    result.futureValue,
    result.lumpSumFutureValue + result.sipFutureValue,
    `${label} future value adds the two ledgers`,
  );
  assertExact(result.totalInvested, inputs.lumpSum + result.totalSipInvested, `${label} invested parts`);
  assertClose(growth, result.estimatedGain, `${label} summed yearly growth`, 1e-9);
  assert(
    result.assumptions.monthlyRate === nominalMonthlyRate(inputs.annualReturnPercent),
    `${label} stores the nominal monthly rate`,
  );
  assert(result.assumptions.lumpSumCompounding === "annual", `${label} lump convention`);
  assert(result.assumptions.sipContributionTiming === "beginning-of-month", `${label} SIP timing`);
  assert(
    result.assumptions.monthlyRateConvention === "nominal-annual-return-divided-by-12",
    `${label} monthly-rate convention`,
  );
  assert(
    result.assumptions.stepUpTiming === "after-each-completed-12-months",
    `${label} step-up timing`,
  );
  assert(
    result.assumptions.inflationAdjustment === "todays-purchasing-power",
    `${label} inflation convention`,
  );
  assert(result.assumptions.illustrativeOnly === true, `${label} remains illustrative`);
  assert(result.assumptions.precision === "full", `${label} keeps full precision`);
  return maxIdentityGap;
}

const sipSource = readFileSync(join(root, "src/components/SipCalculator.jsx"), "utf8");
const sipFormulaSource = readFileSync(join(root, "src/utils/sipFormula.js"), "utf8");
const lumpsumSource = readFileSync(join(root, "src/components/LumpsumCalculator.jsx"), "utf8");
const engineSource = readFileSync(
  join(root, "src/utils/advancedInvestment/advancedInvestmentEngine.js"),
  "utf8",
);
const rulesSource = readFileSync(
  join(root, "src/utils/advancedInvestment/advancedInvestmentRules.js"),
  "utf8",
);
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const compactSip = sipSource.replace(/\s+/g, "");
const compactSipFormula = sipFormulaSource.replace(/\s+/g, "");
const compactLumpsum = lumpsumSource.replace(/\s+/g, "");
const compactEngine = engineSource.replace(/\s+/g, "");

assert(
  packageJson.scripts["validate:advanced-investment"] === "node scripts/validateAdvancedInvestment.js",
  "package.json must expose validate:advanced-investment",
);
assert(compactSip.includes("buildSipSummary"), "SIP calculator must use the shared SIP summary helper");
assert(compactSipFormula.includes("monthlyRate=rate/12/100"), "SIP reference must use the nominal monthly rate");
assert(
  compactSipFormula.includes("monthlyRate===0?monthly*months"),
  "SIP reference must keep the zero-rate branch",
);
assert(
  compactSipFormula.includes("monthly*(((Math.pow(1+monthlyRate,months)-1)/monthlyRate)*(1+monthlyRate))"),
  "SIP reference must keep the beginning-of-month formula",
);
assert(compactSip.includes("max:1000000"), "SIP reference maximum monthly amount is 1000000");
assert(compactSip.includes("max:30"), "SIP reference maximum rate is 30");
assert(compactSip.includes("max:40"), "SIP reference maximum years is 40");
assert(compactLumpsum.includes("rate=annualRate/100"), "Lumpsum reference must divide the annual rate by 100");
assert(
  compactLumpsum.includes("amount*Math.pow(1+rate,years)"),
  "Lumpsum reference must compound annually",
);
assert(compactLumpsum.includes("max:10000000"), "Lumpsum reference maximum amount is 10000000");
assert(
  compactEngine.includes("lumpSum*Math.pow(1+annualRate,years)"),
  "Engine lump sum must compound annually",
);
assert(engineSource.includes("annualReturnPercent / 12 / 100"), "Engine must use the nominal monthly rate");
assert(
  compactEngine.includes("monthlySip*(((Math.pow(1+monthlyRate,months)-1)/monthlyRate)*(1+monthlyRate))"),
  "Engine level SIP must use the existing beginning-of-month expression",
);
assert(
  !engineSource.includes("lumpSum * Math.pow(1 + monthlyRate"),
  "Engine must not compound the lump sum at the monthly rate",
);
assert(!engineSource.includes("Math.round"), "Engine must not round calculation results");
assert(!engineSource.includes("toFixed"), "Engine must not format calculation results");

assert(ADVANCED_INVESTMENT_TITLE === "Illustrative advanced investment estimate", "Title stays illustrative");
assert(ADVANCED_INVESTMENT_DESCRIPTION.includes("educational"), "Description stays educational");
assert(ADVANCED_INVESTMENT_DESCRIPTION.includes("may"), "Description avoids a promise of growth");
assert(ADVANCED_INVESTMENT_LUMP_SUM_NOTE.includes("once per year"), "Lump-sum note states annual compounding");
assert(ADVANCED_INVESTMENT_LUMP_SUM_NOTE.includes("not compounded monthly"), "Lump-sum note discloses the monthly distinction");
assert(ADVANCED_INVESTMENT_SIP_NOTE.includes("beginning of each month"), "SIP note states contribution timing");
assert(ADVANCED_INVESTMENT_SIP_NOTE.includes("divided by 12"), "SIP note states the nominal monthly rate");
assert(ADVANCED_INVESTMENT_STEP_UP_NOTE.includes("completed 12 months"), "Step-up note states anniversary timing");
assert(ADVANCED_INVESTMENT_STEP_UP_NOTE.includes("first 12 contributions"), "Step-up note protects the first year");
assert(ADVANCED_INVESTMENT_INFLATION_NOTE.includes("today's purchasing power"), "Inflation note states purchasing power");
assert(ADVANCED_INVESTMENT_INFLATION_NOTE.includes("inflation rate you enter"), "Inflation note uses the visitor's inflation assumption");
assert(ADVANCED_INVESTMENT_INFLATION_NOTE.includes("terminal future corpus"), "Inflation note discounts the terminal corpus");
assert(
  ADVANCED_INVESTMENT_INFLATION_NOTE.includes("Purchasing-power value minus nominal contributions is not real profit"),
  "Inflation note refuses a real-profit reading",
);
assert(ADVANCED_INVESTMENT_INVESTED_LABEL === "Nominal contributions", "Invested label names nominal contributions");
assert(ADVANCED_INVESTMENT_INVESTED_NOTE.includes("nominal contributions"), "Invested note defines nominal contributions");
assert(ADVANCED_INVESTMENT_GAIN_LABEL === "Illustrative nominal gain", "Gain label stays nominal");
assert(
  ADVANCED_INVESTMENT_GAIN_NOTE === "Estimated gain is the nominal future value minus nominal contributions.",
  "Gain note defines nominal future value minus nominal contributions",
);
assert(
  ADVANCED_INVESTMENT_INFLATION_ADJUSTED_LABEL === "Terminal value in today's purchasing power",
  "Purchasing-power label names the terminal value",
);
assert(ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE.includes("extraordinarily large hypothetical values"), "Extreme-value note names hypothetical size");
assert(ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE.includes("large monthly SIP contributions"), "Extreme-value note names large SIP contributions");
assert(ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE.includes("high annual step-ups"), "Extreme-value note names high step-ups");
assert(
  ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE.includes("not predictions or promised outcomes"),
  "Extreme-value note denies predictions and promised outcomes",
);
assert(ADVANCED_INVESTMENT_STORY.includes("nominal contributions"), "Story keeps nominal contributions");
assert(ADVANCED_INVESTMENT_STORY.includes("not real profit"), "Story refuses a real-profit reading");
assert(ADVANCED_INVESTMENT_DISPLAY_NOTE.includes("whole rupees"), "Display note says whole rupees");
assert(ADVANCED_INVESTMENT_DISPLAY_NOTE.includes("full calculation precision"), "Display note keeps full calculation precision");
assert(ADVANCED_INVESTMENT_BEGINNER_TITLE === "How to read this illustration", "Beginner section has a plain title");
assert(ADVANCED_INVESTMENT_BEGINNER_POINTS.length === 6, "Beginner explanation has six short points");
assert(
  ADVANCED_INVESTMENT_BEGINNER_POINTS.some((point) => point.includes("not a profit figure")),
  "Beginner explanation refuses a profit reading of purchasing power",
);
assert(ADVANCED_INVESTMENT_CHART_TITLE.includes("after each year"), "Chart title describes the yearly balance");
assert(ADVANCED_INVESTMENT_CHART_NOTE.includes("nominal closing balance"), "Chart note names the nominal line");
assert(ADVANCED_INVESTMENT_CHART_NOTE.includes("today's purchasing power"), "Chart note names the purchasing-power line");
assert(ADVANCED_INVESTMENT_TABLE_TITLE === "Year-by-year illustration", "Table title names the yearly illustration");
assert(ADVANCED_INVESTMENT_PRECISION_NOTE.includes("full calculation precision"), "Precision note stays explicit");
assert(ADVANCED_INVESTMENT_SCOPE_NOTE.includes("educational"), "Scope stays educational");
assert(ADVANCED_INVESTMENT_SCOPE_NOTE.includes("not a prediction"), "Scope refuses a prediction");
assert(ADVANCED_INVESTMENT_STARTING_VALUE_NOTE.includes("not a suggested"), "Starting values are not a suggestion");
assert(ADVANCED_INVESTMENT_LIMIT_NOTE.includes("zero lump sum"), "Limits allow a SIP-only illustration");
assert(ADVANCED_INVESTMENT_LIMIT_NOTE.includes("zero monthly SIP"), "Limits allow a lump-sum-only illustration");
assert(ADVANCED_INVESTMENT_ZERO_RETURN_NOTE.includes("no growth"), "Zero return is described as no growth");
assert(ADVANCED_INVESTMENT_STORY.includes("beginning of each month"), "Story keeps SIP timing");
assert(ADVANCED_INVESTMENT_STORY.includes("completed 12 months"), "Story keeps step-up timing");
assert(ADVANCED_INVESTMENT_STORY.includes("today's purchasing power"), "Story keeps purchasing power");
assert(ADVANCED_INVESTMENT_LUMP_SUM_FORMULA.includes("(1 + annual return)^years"), "Lump-sum formula is annual");
assert(ADVANCED_INVESTMENT_SIP_FORMULA.includes("annual return / 12 / 100"), "SIP formula uses the nominal monthly rate");
assert(ADVANCED_INVESTMENT_SIP_FORMULA.includes("(1 + r)"), "SIP formula keeps the beginning-of-month factor");
assert(ADVANCED_INVESTMENT_STEP_UP_FORMULA.includes("completed 12 months"), "Step-up formula states the anniversary");
assert(ADVANCED_INVESTMENT_INFLATION_FORMULA.includes("(1 + annual inflation)^years"), "Inflation formula deflates the nominal value");
assert(
  formatAdvancedInvestmentYearsError(1, 40).includes("whole number of years"),
  "Invalid years are rejected as whole years",
);

const publicCopy = `${rulesSource}\n${engineSource}`;
const REAL_PROFIT_DENIAL = "Purchasing-power value minus nominal contributions is not real profit";
const copyWithoutRealProfitDenial = publicCopy.replaceAll(REAL_PROFIT_DENIAL, "");
assert(publicCopy.includes("not predictions or promised outcomes"), "Public copy keeps the extreme-value denial");
assert(!/\bguaranteed\b/i.test(publicCopy), "Copy must not use guaranteed wording");
assert(publicCopy.includes(REAL_PROFIT_DENIAL), "Public copy keeps the real-profit denial");
assert(!/real profit/i.test(copyWithoutRealProfitDenial), "Copy must not describe a real profit");
[
  [/\bapproved\b/i, "Copy must not say approved"],
  [/\bbest\b/i, "Copy must not say best"],
  [/\blowest\b/i, "Copy must not say lowest"],
  [/\bcertain\b/i, "Copy must not say certain"],
  [/official approval/i, "Copy must not say official approval"],
].forEach(([pattern, message]) => {
  assert(!pattern.test(publicCopy), message);
});

assert(ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum.min === 0, "Lump sum may be zero");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum.max === 10000000, "Lump sum maximum matches the lumpsum calculator");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip.min === 0, "Monthly SIP may be zero");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip.max === 1000000, "Monthly SIP maximum matches the SIP calculator");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent.min === 0, "Return may be zero");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent.max === 30, "Return maximum matches the existing calculators");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.years.min === 1, "Period starts at 1 year");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.years.max === 40, "Period maximum matches the existing calculators");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent.min === 0, "Step-up may be zero");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent.max === 50, "Step-up maximum is 50");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.inflationPercent.min === 0, "Inflation may be zero");
assert(ADVANCED_INVESTMENT_INPUT_LIMITS.inflationPercent.max === 15, "Inflation maximum is 15");

Object.entries(ADVANCED_INVESTMENT_DEFAULTS).forEach(([key, value]) => {
  const limits = ADVANCED_INVESTMENT_INPUT_LIMITS[key];
  assert(value >= limits.min && value <= limits.max, `Default ${key} is inside its illustration limits`);
});

const defaultEstimate = calculateAdvancedInvestmentEstimate();
assert(defaultEstimate.valid, "Default illustration is valid");
assert(defaultEstimate.validationErrors.length === 0, "Default illustration has no validation errors");
assert(defaultEstimate.assumptions.inputs.lumpSum === 500000, "Default lump sum");
assert(defaultEstimate.assumptions.inputs.monthlySip === 10000, "Default monthly SIP");
assert(defaultEstimate.assumptions.inputs.annualReturnPercent === 12, "Default return");
assert(defaultEstimate.assumptions.inputs.years === 10, "Default years");
assert(defaultEstimate.assumptions.inputs.annualStepUpPercent === 10, "Default step-up");
assert(defaultEstimate.assumptions.inputs.inflationPercent === 6, "Default inflation");
assert(
  defaultEstimate.inflationAdjustedValue < defaultEstimate.futureValue,
  "Positive inflation restates a lower purchasing-power value",
);
assert(defaultEstimate.estimatedGain > 0, "Default illustration has positive illustrative gain");
const defaultGap = assertReconciliation(defaultEstimate, "Default");

const explicitDefaults = calculateAdvancedInvestmentEstimate({ ...ADVANCED_INVESTMENT_DEFAULTS });
assertExact(explicitDefaults.futureValue, defaultEstimate.futureValue, "Omitted inputs use the starting values");
const undefinedReturn = calculateAdvancedInvestmentEstimate({ annualReturnPercent: undefined });
assertExact(undefinedReturn.futureValue, defaultEstimate.futureValue, "Undefined return uses the starting value");

const sipVectors = [
  { monthly: 10000, rate: 12, years: 15 },
  { monthly: 500, rate: 12, years: 1 },
  { monthly: 1000000, rate: 30, years: 40 },
  { monthly: 10000, rate: 0, years: 10 },
  { monthly: 25000, rate: 7.5, years: 20 },
  { monthly: 10000, rate: 12.25, years: 8 },
  { monthly: 10000, rate: 0, years: 1 },
  { monthly: 10000, rate: 30, years: 40 },
];

sipVectors.forEach((vector) => {
  const expected = referenceSipFutureValue(vector.monthly, vector.rate, vector.years);
  const result = illustrate({
    monthlySip: vector.monthly,
    annualReturnPercent: vector.rate,
    years: vector.years,
  });
  assert(result.valid, `SIP reference ${vector.monthly}/${vector.rate}/${vector.years} is valid`);
  assertExact(result.lumpSumFutureValue, 0, `SIP-only lump ledger ${vector.years}y`);
  assertExact(result.sipFutureValue, expected, `SIP reference ${vector.monthly} at ${vector.rate}% for ${vector.years}y`);
  assertExact(result.futureValue, expected, `SIP-only future value ${vector.monthly}/${vector.rate}/${vector.years}`);
  assertExact(
    levelSipFutureValue(vector.monthly, vector.rate, vector.years),
    expected,
    `Level SIP helper ${vector.monthly}/${vector.rate}/${vector.years}`,
  );
  assertExact(
    stepUpSipFutureValue(vector.monthly, vector.rate, 0, vector.years),
    expected,
    `Zero step-up helper ${vector.monthly}/${vector.rate}/${vector.years}`,
  );
  result.yearlySchedule.forEach((row) => {
    assertExact(
      row.sipClosing,
      referenceSipFutureValue(vector.monthly, vector.rate, row.year),
      `SIP schedule year ${row.year} of ${vector.monthly}/${vector.rate}/${vector.years}`,
    );
  });
  assertReconciliation(result, `SIP ${vector.monthly}/${vector.rate}/${vector.years}`);
});

const lumpVectors = [
  { amount: 500000, rate: 12, years: 10 },
  { amount: 10000, rate: 0, years: 1 },
  { amount: 10000000, rate: 30, years: 40 },
  { amount: 10000, rate: 8.5, years: 7 },
  { amount: 250000, rate: 0, years: 40 },
  { amount: 123456, rate: 12.25, years: 13 },
];

lumpVectors.forEach((vector) => {
  const expected = referenceLumpsumFutureValue(vector.amount, vector.rate, vector.years);
  const monthlyCompounded =
    vector.amount * Math.pow(1 + vector.rate / 12 / 100, vector.years * 12);
  const result = illustrate({
    lumpSum: vector.amount,
    annualReturnPercent: vector.rate,
    years: vector.years,
    annualStepUpPercent: 20,
  });
  assert(result.valid, `Lumpsum reference ${vector.amount}/${vector.rate}/${vector.years} is valid`);
  assertExact(result.sipFutureValue, 0, `Lump-only SIP ledger ${vector.amount}`);
  assertExact(result.totalSipInvested, 0, `Lump-only SIP invested ${vector.amount}`);
  assertExact(
    result.lumpSumFutureValue,
    expected,
    `Lumpsum reference ${vector.amount} at ${vector.rate}% for ${vector.years}y`,
  );
  assertExact(result.futureValue, expected, `Lump-only future value ${vector.amount}/${vector.rate}/${vector.years}`);
  assertExact(
    lumpSumFutureValue(vector.amount, vector.rate, vector.years),
    expected,
    `Lump helper ${vector.amount}/${vector.rate}/${vector.years}`,
  );
  if (vector.rate !== 0 && vector.years > 0) {
    assert(
      result.lumpSumFutureValue !== monthlyCompounded,
      `Lump sum ${vector.amount}/${vector.rate}/${vector.years} must not use monthly compounding`,
    );
  }
  assertReconciliation(result, `Lump ${vector.amount}/${vector.rate}/${vector.years}`);
});

const combinedVectors = [
  { lumpSum: 500000, monthly: 10000, rate: 12, years: 10 },
  { lumpSum: 10000, monthly: 500, rate: 0, years: 1 },
  { lumpSum: 10000000, monthly: 1000000, rate: 30, years: 40 },
  { lumpSum: 250000, monthly: 15000, rate: 7.5, years: 20 },
];

combinedVectors.forEach((vector) => {
  const expected =
    referenceLumpsumFutureValue(vector.lumpSum, vector.rate, vector.years) +
    referenceSipFutureValue(vector.monthly, vector.rate, vector.years);
  const result = illustrate({
    lumpSum: vector.lumpSum,
    monthlySip: vector.monthly,
    annualReturnPercent: vector.rate,
    years: vector.years,
  });
  assertExact(
    result.futureValue,
    expected,
    `Combined zero step-up ${vector.lumpSum}+${vector.monthly} at ${vector.rate}% for ${vector.years}y`,
  );
  assertReconciliation(result, `Combined ${vector.lumpSum}/${vector.monthly}/${vector.rate}/${vector.years}`);
});

const oneYearStepped = illustrate({
  monthlySip: 10000,
  annualReturnPercent: 12,
  years: 1,
  annualStepUpPercent: 25,
});
const oneYearLevel = illustrate({
  monthlySip: 10000,
  annualReturnPercent: 12,
  years: 1,
  annualStepUpPercent: 0,
});
assertExact(
  oneYearStepped.futureValue,
  oneYearLevel.futureValue,
  "A one-year illustration does not apply a step-up",
);
assertExact(
  oneYearStepped.futureValue,
  referenceSipFutureValue(10000, 12, 1),
  "One-year stepped SIP matches the level SIP reference",
);

const anniversary = illustrate({
  lumpSum: 0,
  monthlySip: 10000,
  annualReturnPercent: 0,
  years: 2,
  annualStepUpPercent: 10,
  inflationPercent: 0,
});
assertExact(anniversary.yearlySchedule[0].sipMonthlyAmount, 10000, "Year 1 SIP stays at the starting amount");
assertExact(anniversary.yearlySchedule[0].sipContributed, 120000, "Year 1 contributes 12 starting instalments");
assertExact(anniversary.yearlySchedule[1].sipMonthlyAmount, 11000, "Year 2 SIP steps up after 12 months");
assertExact(anniversary.yearlySchedule[1].sipContributed, 132000, "Year 2 contributes 12 stepped instalments");
assertExact(anniversary.totalSipInvested, 252000, "Two-year zero-return step-up invests 252000");
assertExact(anniversary.futureValue, 252000, "Zero return keeps the future value equal to contributions");
assertExact(anniversary.estimatedGain, 0, "Zero return has no illustrative gain");
assert(anniversary.totalSipInvested !== 11 * 10000 + 13 * 11000, "Step-up does not move the 12th instalment");
assert(anniversary.totalSipInvested !== 12 * 11000 + 12 * 12100, "Step-up does not apply before the first year");

const secondAnniversary = illustrate({
  monthlySip: 10000,
  annualReturnPercent: 0,
  years: 3,
  annualStepUpPercent: 10,
});
assertExact(secondAnniversary.yearlySchedule[0].sipMonthlyAmount, 10000, "First anniversary year is unstepped");
assertExact(
  secondAnniversary.yearlySchedule[1].sipMonthlyAmount,
  10000 * Math.pow(1.1, 1),
  "Second year uses one completed step-up",
);
assertExact(
  secondAnniversary.yearlySchedule[2].sipMonthlyAmount,
  10000 * Math.pow(1.1, 2),
  "Third year uses two completed step-ups",
);
assertExact(secondAnniversary.estimatedGain, 0, "Three-year zero return still has no gain");
assertReconciliation(secondAnniversary, "Second step-up anniversary");

const stepUpCases = [
  { monthly: 1000, rate: 12, stepUp: 10, years: 2 },
  { monthly: 10000, rate: 12, stepUp: 10, years: 5 },
  { monthly: 25000, rate: 7.5, stepUp: 5, years: 20 },
  { monthly: 10000, rate: 0, stepUp: 10, years: 10 },
  { monthly: 1000000, rate: 30, stepUp: 50, years: 40 },
  { monthly: 10000, rate: 12.25, stepUp: 12.5, years: 8 },
];

stepUpCases.forEach((vector) => {
  const expected = referenceStepUpSimulation(vector.monthly, vector.rate, vector.stepUp, vector.years);
  const result = illustrate({
    monthlySip: vector.monthly,
    annualReturnPercent: vector.rate,
    years: vector.years,
    annualStepUpPercent: vector.stepUp,
  });
  assertClose(
    result.sipFutureValue,
    expected,
    `Step-up simulation ${vector.monthly} at ${vector.rate}% step ${vector.stepUp}% for ${vector.years}y`,
    1e-9,
  );
  assertClose(
    stepUpSipFutureValue(vector.monthly, vector.rate, vector.stepUp, vector.years),
    expected,
    `Step-up helper simulation ${vector.years}y`,
    1e-9,
  );
  result.yearlySchedule.forEach((row) => {
    assertClose(
      row.sipClosing,
      referenceStepUpSimulation(vector.monthly, vector.rate, vector.stepUp, row.year),
      `Step-up schedule year ${row.year} of ${vector.years}`,
      1e-9,
    );
  });
  assertReconciliation(result, `Step-up ${vector.monthly}/${vector.rate}/${vector.stepUp}/${vector.years}`);
});

const shared = {
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 10,
  inflationPercent: 6,
};
const lumpPart = illustrate({ ...shared, lumpSum: 500000, monthlySip: 0 });
const sipPart = illustrate({ ...shared, lumpSum: 0, monthlySip: 10000 });
const combinedPart = illustrate({ ...shared, lumpSum: 500000, monthlySip: 10000 });
assertExact(combinedPart.lumpSumFutureValue, lumpPart.futureValue, "Combined lump ledger matches lump-only");
assertExact(combinedPart.sipFutureValue, sipPart.futureValue, "Combined SIP ledger matches SIP-only");
assertExact(
  combinedPart.futureValue,
  lumpPart.futureValue + sipPart.futureValue,
  "Combined future value equals the separate illustrations",
);
assertExact(
  combinedPart.totalInvested,
  lumpPart.totalInvested + sipPart.totalInvested,
  "Combined invested amount equals the separate illustrations",
);
assertClose(
  combinedPart.estimatedGain,
  lumpPart.estimatedGain + sipPart.estimatedGain,
  "Combined illustrative gain equals the separate illustrations",
  1e-9,
);
assertClose(
  combinedPart.inflationAdjustedValue,
  lumpPart.inflationAdjustedValue + sipPart.inflationAdjustedValue,
  "Purchasing power adds across the separate ledgers",
  1e-9,
);

const lumpWithoutStep = illustrate({
  lumpSum: 500000,
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 0,
});
const lumpWithStep = illustrate({
  lumpSum: 500000,
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 50,
});
assertExact(lumpWithStep.futureValue, lumpWithoutStep.futureValue, "Step-up does not change a lump-sum-only illustration");

const nominal = illustrate({
  lumpSum: 500000,
  monthlySip: 10000,
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 10,
  inflationPercent: 0,
});
const inflated = illustrate({
  lumpSum: 500000,
  monthlySip: 10000,
  annualReturnPercent: 12,
  years: 10,
  annualStepUpPercent: 10,
  inflationPercent: 6,
});
assertExact(nominal.futureValue, inflated.futureValue, "Inflation does not change the nominal future value");
assertExact(nominal.inflationAdjustedValue, nominal.futureValue, "Zero inflation leaves purchasing power equal to nominal value");
assertExact(
  inflated.inflationAdjustedValue,
  referencePurchasingPower(inflated.futureValue, 6, 10),
  "Inflation adjustment uses today's purchasing-power formula",
);

const zeroReturn = illustrate({
  lumpSum: 200000,
  monthlySip: 10000,
  annualReturnPercent: 0,
  years: 10,
  annualStepUpPercent: 10,
  inflationPercent: 0,
});
assert(zeroReturn.valid, "Zero return with step-up is valid");
assertExact(zeroReturn.estimatedGain, 0, "Zero return gain is zero");
assertExact(zeroReturn.futureValue, zeroReturn.totalInvested, "Zero return future value equals the amount invested");
assert(zeroReturn.totalSipInvested > 10000 * 120, "Step-up still increases contributions when return is zero");
assertReconciliation(zeroReturn, "Zero return with step-up");

const zeroReturnInflated = illustrate({
  lumpSum: 0,
  monthlySip: 10000,
  annualReturnPercent: 0,
  years: 10,
  annualStepUpPercent: 0,
  inflationPercent: 6,
});
assertExact(zeroReturnInflated.futureValue, 10000 * 120, "Zero return level SIP is the sum of contributions");
assertExact(zeroReturnInflated.estimatedGain, 0, "Inflation does not create a nominal gain");
assert(
  zeroReturnInflated.inflationAdjustedValue < zeroReturnInflated.totalInvested,
  "Inflation can reduce purchasing power when the illustrated return is zero",
);
assertExact(
  zeroReturnInflated.inflationAdjustedValue,
  referencePurchasingPower(10000 * 120, 6, 10),
  "Zero-return purchasing power uses the inflation formula",
);

const equalRates = illustrate({
  lumpSum: 500000,
  annualReturnPercent: 6,
  years: 10,
  inflationPercent: 6,
});
assertExact(equalRates.inflationAdjustedValue, 500000, "Equal annual rates restate the lump sum in today's purchasing power");

const nothingInvested = illustrate({
  years: 5,
  annualReturnPercent: 12,
  annualStepUpPercent: 10,
  inflationPercent: 6,
});
assert(nothingInvested.valid, "Zero lump sum and zero SIP is a valid empty illustration");
assertExact(nothingInvested.futureValue, 0, "Empty illustration future value is zero");
assertExact(nothingInvested.totalInvested, 0, "Empty illustration invests zero");
assertExact(nothingInvested.estimatedGain, 0, "Empty illustration gain is zero");
assertExact(nothingInvested.inflationAdjustedValue, 0, "Empty illustration purchasing power is zero");
assert(nothingInvested.yearlySchedule.length === 5, "Empty illustration still reconciles every year");
assertReconciliation(nothingInvested, "Empty illustration");

const highBoundary = illustrate({
  lumpSum: 10000000,
  monthlySip: 1000000,
  annualReturnPercent: 30,
  years: 40,
  annualStepUpPercent: 50,
  inflationPercent: 15,
});
assert(highBoundary.valid, "High-boundary inputs are valid");
assert(Number.isFinite(highBoundary.futureValue), "High-boundary future value is finite");
assert(Number.isFinite(highBoundary.inflationAdjustedValue), "High-boundary purchasing power is finite");
assert(highBoundary.futureValue > 0, "High-boundary future value is positive");
assert(
  highBoundary.inflationAdjustedValue < highBoundary.futureValue,
  "High-boundary inflation restates a lower purchasing-power value",
);
assertClose(
  highBoundary.sipFutureValue,
  referenceStepUpSimulation(1000000, 30, 50, 40),
  "High-boundary SIP matches the monthly simulation",
  1e-9,
);
assertExact(
  highBoundary.lumpSumFutureValue,
  referenceLumpsumFutureValue(10000000, 30, 40),
  "High-boundary lump sum matches annual compounding",
);
const highGap = assertReconciliation(highBoundary, "High boundary");

const boundaryAccepted = [
  { lumpSum: 0, monthlySip: 0, annualReturnPercent: 0, years: 1, annualStepUpPercent: 0, inflationPercent: 0 },
  { lumpSum: 10000000, monthlySip: 1000000, annualReturnPercent: 30, years: 40, annualStepUpPercent: 50, inflationPercent: 15 },
];
boundaryAccepted.forEach((inputs, index) => {
  const result = calculateAdvancedInvestmentEstimate(inputs);
  assert(result.valid, `Boundary set ${index + 1} is accepted`);
});

function assertRejected(inputs, expectedCode, label) {
  const result = calculateAdvancedInvestmentEstimate(inputs);
  assert(result.valid === false, `${label} is rejected`);
  assert(result.futureValue === null, `${label} does not return a future value`);
  assert(result.inflationAdjustedValue === null, `${label} does not return purchasing power`);
  assert(result.yearlySchedule.length === 0, `${label} does not return a schedule`);
  assert(
    result.validationErrors.some((error) => error.code === expectedCode),
    `${label} reports ${expectedCode}`,
  );
  assert(
    result.validationErrors.every((error) => typeof error.message === "string" && error.message.length > 0),
    `${label} has an explicit message`,
  );
  return result;
}

assertRejected({ lumpSum: -1 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Negative lump sum");
assertRejected({ monthlySip: -0.01 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Negative SIP");
assertRejected({ annualReturnPercent: -0.1 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Negative return");
assertRejected({ annualReturnPercent: 30.0001 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Return above 30");
assertRejected({ annualReturnPercent: 31 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Return of 31");
assertRejected({ annualStepUpPercent: -1 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Negative step-up");
assertRejected({ annualStepUpPercent: 50.0001 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Step-up above 50");
assertRejected({ inflationPercent: -1 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Negative inflation");
assertRejected({ inflationPercent: 15.0001 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Inflation above 15");
assertRejected({ lumpSum: 10000000.01 }, ADVANCED_INVESTMENT_INVALID_RANGE, "Lump sum above 10000000");
assertRejected({ monthlySip: 1000000.01 }, ADVANCED_INVESTMENT_INVALID_RANGE, "SIP above 1000000");
assertRejected({ years: 0 }, ADVANCED_INVESTMENT_INVALID_YEARS, "Zero years");
assertRejected({ years: 41 }, ADVANCED_INVESTMENT_INVALID_YEARS, "41 years");
assertRejected({ years: 1.5 }, ADVANCED_INVESTMENT_INVALID_YEARS, "Fractional years");
assertRejected({ years: -1 }, ADVANCED_INVESTMENT_INVALID_YEARS, "Negative years");
assertRejected({ lumpSum: Number.NaN }, ADVANCED_INVESTMENT_INVALID_INPUT, "NaN lump sum");
assertRejected({ monthlySip: Number.POSITIVE_INFINITY }, ADVANCED_INVESTMENT_INVALID_INPUT, "Infinite SIP");
assertRejected({ annualReturnPercent: Number.NEGATIVE_INFINITY }, ADVANCED_INVESTMENT_INVALID_INPUT, "Negative infinite return");
assertRejected({ years: "10" }, ADVANCED_INVESTMENT_INVALID_INPUT, "Numeric string years");
assertRejected({ lumpSum: null }, ADVANCED_INVESTMENT_INVALID_INPUT, "Null lump sum");
assertRejected({ monthlySip: true }, ADVANCED_INVESTMENT_INVALID_INPUT, "Boolean SIP");
assertRejected({ inflationPercent: {} }, ADVANCED_INVESTMENT_INVALID_INPUT, "Object inflation");

const manyErrors = assertRejected(
  { lumpSum: -5, monthlySip: "10000", years: 2.5, annualReturnPercent: 45 },
  ADVANCED_INVESTMENT_INVALID_RANGE,
  "Several invalid inputs",
);
assert(manyErrors.validationErrors.length === 4, "Several invalid inputs are all reported");
assert(
  manyErrors.validationErrors.some((error) => error.code === ADVANCED_INVESTMENT_INVALID_INPUT),
  "A non-numeric input keeps its own error",
);
assert(
  manyErrors.validationErrors.some((error) => error.code === ADVANCED_INVESTMENT_INVALID_YEARS),
  "A fractional period keeps its own error",
);

const nullInput = calculateAdvancedInvestmentEstimate(null);
assert(nullInput.valid === false, "Null input is rejected");
assert(nullInput.validationErrors[0].code === ADVANCED_INVESTMENT_INVALID_INPUT, "Null input is an invalid input");
assert(nullInput.futureValue === null, "Null input has no future value");

const arrayInput = calculateAdvancedInvestmentEstimate([500000, 10000]);
assert(arrayInput.valid === false, "Array input is rejected");
assert(arrayInput.futureValue === null, "Array input has no future value");

const negativeNotClamped = calculateAdvancedInvestmentEstimate({ lumpSum: -100 });
assert(negativeNotClamped.valid === false, "A negative lump sum is not silently treated as zero");
assert(negativeNotClamped.futureValue === null, "A negative lump sum does not produce a zero estimate");

assert(
  ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW === "numerical-overflow",
  "Non-finite results use the numerical-overflow code",
);
assert(
  engineSource.includes("ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW"),
  "Engine source contains the non-finite guard",
);
assert(
  engineSource.includes("ADVANCED_INVESTMENT_OVERFLOW_MESSAGE"),
  "Engine source contains the non-finite message",
);

const independentMaximumLump = referenceLumpsumFutureValue(
  ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum.max,
  ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent.max,
  ADVANCED_INVESTMENT_INPUT_LIMITS.years.max,
);
const independentMaximumSip = referenceStepUpSimulation(
  ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip.max,
  ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent.max,
  ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent.max,
  ADVANCED_INVESTMENT_INPUT_LIMITS.years.max,
);
const independentMaximumNominal = independentMaximumLump + independentMaximumSip;
assert(Number.isFinite(independentMaximumLump), "Independent maximum lump sum stays finite");
assert(Number.isFinite(independentMaximumSip), "Independent maximum SIP stays finite");
assert(Number.isFinite(independentMaximumNominal), "Independent maximum nominal total stays finite");
assert(
  independentMaximumNominal < Number.MAX_VALUE,
  "Independent maximum nominal total stays below the JavaScript finite ceiling",
);
assert(highBoundary.valid === true, "Approved maximum is a valid illustration");
assert(
  highBoundary.validationErrors.every((error) => error.code !== ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW),
  "Approved maximum does not enter the numerical-overflow branch",
);
assert(
  [highBoundary.futureValue, highBoundary.totalInvested, highBoundary.estimatedGain, highBoundary.inflationAdjustedValue]
    .every((value) => Number.isFinite(value)),
  "Approved maximum headline values stay finite",
);
const aboveApprovedReturn = calculateAdvancedInvestmentEstimate({
  lumpSum: ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum.max,
  monthlySip: ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip.max,
  annualReturnPercent: ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent.max + 1,
  years: ADVANCED_INVESTMENT_INPUT_LIMITS.years.max,
  annualStepUpPercent: ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent.max,
  inflationPercent: ADVANCED_INVESTMENT_INPUT_LIMITS.inflationPercent.max,
});
assert(aboveApprovedReturn.valid === false, "A return above the approved maximum is rejected");
assert(
  aboveApprovedReturn.validationErrors.every((error) => error.code !== ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW),
  "An out-of-range return is not reported as numerical overflow",
);
const calculatorSource = readFileSync(
  join(root, "src/components/AdvancedInvestmentCalculator.jsx"),
  "utf8",
);
const pageSource = readFileSync(
  join(root, "src/pages/AdvancedInvestmentCalculatorPage.jsx"),
  "utf8",
);
const appSource = readFileSync(join(root, "src/App.jsx"), "utf8");
const inventorySource = readFileSync(join(root, "src/data/calculators.js"), "utf8");
const compactCalculator = calculatorSource.replace(/\s+/g, "");

assert(calculatorSource.includes("calculateAdvancedInvestmentEstimate"), "UI must call the reviewed engine");
assert(calculatorSource.includes("ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE"), "UI must show the extreme-value disclosure");
assert(calculatorSource.includes("ADVANCED_INVESTMENT_INVESTED_NOTE"), "UI must explain nominal contributions");
assert(calculatorSource.includes("ADVANCED_INVESTMENT_GAIN_NOTE"), "UI must explain nominal gain");
assert(calculatorSource.includes("ADVANCED_INVESTMENT_INFLATION_NOTE"), "UI must explain purchasing power");
assert(calculatorSource.includes("ADVANCED_INVESTMENT_BEGINNER_POINTS"), "UI must include the beginner explanation");
assert(calculatorSource.includes("yearlySchedule"), "UI must render the engine year-by-year schedule");
assert(!compactCalculator.includes("Math.pow"), "UI must not reimplement compounding");
assert(!calculatorSource.includes("/ 12 / 100"), "UI must not reimplement the monthly rate");
assert(!calculatorSource.includes("SipCalculator"), "UI must not alter the SIP calculator");
assert(!calculatorSource.includes("LumpsumCalculator"), "UI must not alter the lumpsum calculator");
assert(pageSource.includes("AdvancedInvestmentCalculator"), "Page shell must render the new calculator");
assert(calculatorSource.includes("SIP contributions this year"), "Year table names this year's SIP contributions");
assert(
  calculatorSource.includes(">Understanding your illustration<"),
  "Disclosure heading stays educational",
);
assert(
  !calculatorSource.includes("Before you rely on these figures"),
  "Disclosure heading does not invite reliance",
);
assert(
  appSource.includes('path="/advanced-investment-calculator"'),
  "Local route is /advanced-investment-calculator",
);
assert(
  appSource.includes("AdvancedInvestmentCalculatorPage"),
  "Route renders the advanced investment page",
);
assert(
  inventorySource.includes('path: "/advanced-investment-calculator"'),
  "Calculator inventory includes the advanced investment illustration",
);
const priorCalculatorPaths = [
  "/sip-calculator",
  "/emi-calculator",
  "/fd-calculator",
  "/ppf-calculator",
  "/retirement-calculator",
  "/goal-planner",
  "/cagr-calculator",
  "/lumpsum-calculator",
  "/rd-calculator",
  "/swp-calculator",
  "/inflation-calculator",
  "/gratuity-calculator",
  "/epf-calculator",
  "/nps-calculator",
  "/home-loan-eligibility-calculator",
  "/loan-prepayment-calculator",
  "/gst-calculator",
  "/income-tax-calculator",
  "/hra-calculator",
  "/compound-interest-calculator",
];
assert(ALL_CALCULATORS.length === 22, "Inventory lists 22 calculators");
assert(
  priorCalculatorPaths.every((path, index) => ALL_CALCULATORS[index]?.path === path),
  "The first 20 calculator paths stay in place",
);
assert(
  ALL_CALCULATORS[20]?.path === "/advanced-investment-calculator",
  "Advanced investment is calculator #21",
);
assert(
  ALL_CALCULATORS[20]?.title === "Advanced Investment Calculator",
  "Calculator #21 keeps an educational inventory title",
);

const NUMERICAL_OVERFLOW_TESTING_LIMITATION =
  "The numerical-overflow branch cannot be triggered within the approved input limits. Independent evaluation of those maxima stays finite, so this script does not claim the branch was exercised. It checks that the guard is present and that the approved maximum remains a finite, valid illustration.";

const summary = {
  checks,
  failures: failures.length,
  defaultFutureValue: defaultEstimate.futureValue,
  defaultInflationAdjustedValue: defaultEstimate.inflationAdjustedValue,
  defaultEstimatedGain: defaultEstimate.estimatedGain,
  defaultReconciliationGap: defaultGap,
  sipReference: comparisons.find((item) => item.label === "SIP reference 10000 at 12% for 15y"),
  lumpsumReference: comparisons.find((item) => item.label === "Lumpsum reference 500000 at 12% for 10y"),
  combinedReference: comparisons.find((item) =>
    item.label.startsWith("Combined zero step-up 500000+10000"),
  ),
  stepUpAnniversaryInvested: anniversary.totalSipInvested,
  highBoundary: {
    futureValue: highBoundary.futureValue,
    lumpSumFutureValue: highBoundary.lumpSumFutureValue,
    sipFutureValue: highBoundary.sipFutureValue,
    inflationAdjustedValue: highBoundary.inflationAdjustedValue,
    totalInvested: highBoundary.totalInvested,
    estimatedGain: highBoundary.estimatedGain,
    reconciliationGap: highGap,
  },
  numericalOverflow: {
    branchExercised: false,
    limitation: NUMERICAL_OVERFLOW_TESTING_LIMITATION,
    approvedMaximumFinite: Number.isFinite(highBoundary.futureValue) && highBoundary.valid === true,
    independentMaximumNominal,
  },
};

if (failures.length > 0) {
  console.error(`Advanced investment validation failed: ${failures.length} of ${checks} checks`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  console.error(JSON.stringify(summary, null, 2));
  process.exit(1);
}

console.log(`Advanced investment validation passed: ${checks} checks.`);
console.log(JSON.stringify(summary, null, 2));
