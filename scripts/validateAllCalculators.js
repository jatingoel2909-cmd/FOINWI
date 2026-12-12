/**
 * Central calculator validation runner.
 *
 * Reuses exported engines where they exist. Several simple calculators keep
 * their pure calculation functions local to JSX components; their current
 * calculation expressions are mirrored here for deterministic Node checks.
 * This script intentionally does not modify calculator behavior.
 *
 * Run: npm run validate:calculators
 */

import {
  buildEmiSummary,
  calculateEmi,
  calculateEmiFromMonths,
} from "../src/utils/emiFormula.js";
import {
  buildSipSummary,
  calculateSipFutureValue,
} from "../src/utils/sipFormula.js";
import { calculateLoanEligibility } from "../src/utils/loanEligibilityEngine.js";
import { estimateSameEmiPrepayment } from "../src/utils/prepaymentEngine.js";
import {
  formatCurrency,
  parseDecimalInput,
  parseFormattedInput,
  parseIntegerInput,
} from "../src/utils/calculatorFormat.js";
import { calculateIncomeTaxEstimate } from "../src/utils/incomeTax/incomeTaxEngine.js";
import { INCOME_TAX_REGIMES } from "../src/utils/incomeTax/incomeTaxRules.js";
import { calculateGratuityEstimate } from "../src/utils/gratuity/gratuityEngine.js";
import { calculateEpfEstimate } from "../src/utils/epf/epfEngine.js";
import { calculatePpfEstimate } from "../src/utils/ppf/ppfEngine.js";
import { calculateHraEstimate } from "../src/utils/hra/hraEngine.js";
import { HRA_CITY_CATEGORY_50 } from "../src/utils/hra/hraRules.js";
import { calculateNpsEstimate } from "../src/utils/nps/npsEngine.js";
import { calculateGstEstimate } from "../src/utils/gst/gstEngine.js";
import { calculateRetirementEstimate } from "../src/utils/retirement/retirementEngine.js";
import { RETIREMENT_DEFAULTS } from "../src/utils/retirement/retirementRules.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertFiniteNumber(value, label) {
  assert(Number.isFinite(value), `${label} must be finite`);
}

function assertNonNegative(value, label) {
  assertFiniteNumber(value, label);
  assert(value >= 0, `${label} must not be negative`);
}

function assertFields(result, fields, calculator) {
  assert(result && typeof result === "object", `${calculator} must return a result object`);
  fields.forEach((field) => assert(field in result, `${calculator} missing ${field}`));
}

function nearlyEqual(left, right, tolerance = 0.01) {
  return Math.abs(left - right) <= tolerance;
}

function runValidation(name, callback) {
  callback();
  console.log(`✅ ${name} validation passed`);
}

function futureValueOfMonthlyDeposits(monthly, annualRate, years) {
  const months = years * 12;
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return monthly * months;
  return monthly * (((1 + monthlyRate) ** months - 1) / monthlyRate) * (1 + monthlyRate);
}

function compoundValue(principal, annualRate, years, periodsPerYear) {
  if (annualRate === 0) return principal;
  return principal * (1 + annualRate / 100 / periodsPerYear) ** (periodsPerYear * years);
}

function calculateCagr(initial, finalValue, years) {
  if (
    !Number.isFinite(initial) ||
    !Number.isFinite(finalValue) ||
    !Number.isFinite(years) ||
    initial <= 0 ||
    finalValue <= 0 ||
    years <= 0
  ) {
    return null;
  }

  const cagr = ((finalValue / initial) ** (1 / years) - 1) * 100;
  return Number.isFinite(cagr) ? cagr : null;
}

function calculateGoalProjection(goal, savings, monthly, annualRate, years) {
  const months = years * 12;
  const monthlyRate = annualRate / 12 / 100;
  const savingsFv = savings * (1 + monthlyRate) ** months;
  const sipFv = futureValueOfMonthlyDeposits(monthly, annualRate, years);
  const projected = savingsFv + sipFv;
  return { projected, gap: goal - projected, savingsFv, sipFv };
}

function calculateSwp(corpus, monthlyWithdrawal, annualRate, years) {
  const months = years * 12;
  const monthlyRate = annualRate / 12 / 100;
  let balance = corpus;
  let totalWithdrawal = 0;
  let monthsSustained = 0;

  for (let month = 0; month < months; month += 1) {
    balance *= 1 + monthlyRate;
    const availableBalance = Math.max(balance, 0);
    const actualWithdrawal = Math.min(monthlyWithdrawal, availableBalance);
    balance = availableBalance - actualWithdrawal;
    totalWithdrawal += actualWithdrawal;
    monthsSustained += 1;

    if (balance === 0) {
      break;
    }
  }

  return {
    totalWithdrawal,
    remainingValue: Math.max(balance, 0),
    netInvestmentChange: Math.max(balance, 0) + totalWithdrawal - corpus,
    monthsSustained,
    depletedEarly: balance === 0 && monthsSustained < months,
  };
}


function calculateLoanPrepayment(outstanding, annualRate, years, prepayment) {
  return estimateSameEmiPrepayment({
    outstanding,
    annualRate,
    years,
    prepayment,
  });
}

runValidation("SIP", () => {
  const futureValue = futureValueOfMonthlyDeposits(10000, 12, 15);
  const zeroRate = futureValueOfMonthlyDeposits(10000, 0, 15);
  const oneYear = futureValueOfMonthlyDeposits(10000, 12, 1);
  const highValue = futureValueOfMonthlyDeposits(1000000, 30, 40);
  assertNonNegative(futureValue, "SIP future value");
  assert(nearlyEqual(futureValue, 5045759.99510974), "SIP standard vector");
  assert(zeroRate === 1800000, "SIP zero-rate vector");
  assert(nearlyEqual(oneYear, 128093.28043329), "SIP one-year vector");
  assertFiniteNumber(highValue, "SIP high-value result");
  assert(futureValueOfMonthlyDeposits(-1000, 12, 5) < 0, "Negative SIP input is not a valid UI-supported case");
});

function productionSipFormula(monthlyContribution, annualRate, years) {
  const months = years * 12;
  const monthlyRate = annualRate / 12 / 100;
  const futureValue =
    monthlyRate === 0
      ? monthlyContribution * months
      : monthlyContribution *
        (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
          (1 + monthlyRate));
  return futureValue;
}

runValidation("SIP extraction equivalence", () => {
  const fixtures = [
    { monthly: 5000, rate: 12, years: 10, futureValue: 1161695.3817597027, invested: 600000, returns: 561695.3817597027 },
    { monthly: 10000, rate: 10, years: 15, futureValue: 4179242.65759571, invested: 1800000, returns: 2379242.65759571 },
    { monthly: 5000, rate: 0, years: 10, futureValue: 600000, invested: 600000, returns: 0 },
    { monthly: 10000, rate: 12, years: 15, futureValue: 5045759.99510974, invested: 1800000, returns: 3245759.9951097397 },
  ];

  fixtures.forEach((row) => {
    const oracle = productionSipFormula(row.monthly, row.rate, row.years);
    const helperValue = calculateSipFutureValue(row.monthly, row.rate, row.years);
    const summary = buildSipSummary(row.monthly, row.rate, row.years);
    assert(oracle === row.futureValue, `Production oracle drift for ${row.monthly}/${row.rate}/${row.years}`);
    assert(helperValue === oracle, `Shared SIP helper must match production formula for ${row.monthly}/${row.rate}/${row.years}`);
    assert(helperValue === futureValueOfMonthlyDeposits(row.monthly, row.rate, row.years) || nearlyEqual(helperValue, futureValueOfMonthlyDeposits(row.monthly, row.rate, row.years)), `Shared helper must match local SIP oracle for ${row.monthly}/${row.rate}/${row.years}`);
    assert(summary.futureValue === row.futureValue, `Summary futureValue mismatch for ${row.monthly}/${row.rate}/${row.years}`);
    assert(summary.investedAmount === row.invested, `Summary investedAmount mismatch for ${row.monthly}/${row.rate}/${row.years}`);
    assert(summary.estimatedReturns === row.returns, `Summary estimatedReturns mismatch for ${row.monthly}/${row.rate}/${row.years}`);
    assert(summary.months === row.years * 12, `Summary months mismatch for ${row.monthly}/${row.rate}/${row.years}`);
  });

  assert(calculateSipFutureValue(10000, 12, 15) === 5045759.99510974, "Default SIP futureValue extraction regression");
  assert(buildSipSummary(5000, 0, 10).futureValue === 600000, "Zero-rate SIP futureValue must stay 600000");
  assert(buildSipSummary(5000, 0, 10).estimatedReturns === 0, "Zero-rate SIP estimatedReturns must stay 0");
  assert(nearlyEqual(calculateSipFutureValue(10000, 12, 1), 128093.28043329), "One-year SIP helper must match existing vector");
  assert(calculateSipFutureValue(10000, 12, 1) === productionSipFormula(10000, 12, 1), "One-year helper must match production formula");
  assert(calculateSipFutureValue(10000, 10.5, 8) === productionSipFormula(10000, 10.5, 8), "10.5% helper must match production formula");
  assert(Number.isFinite(calculateSipFutureValue(10000, 10.5, 8)), "10.5% SIP result must be finite");
  assert(calculateSipFutureValue(1000000, 30, 40) === productionSipFormula(1000000, 30, 40), "High-boundary helper must match production formula");
  assert(Number.isFinite(calculateSipFutureValue(1000000, 30, 40)), "High-boundary SIP result must be finite");
  assert(calculateSipFutureValue(0, 12, 10) === null, "Non-positive monthly contribution must fail closed");
  assert(calculateSipFutureValue(5000, -1, 10) === null, "Negative annual rate must fail closed");
  assert(calculateSipFutureValue(5000, 12, 0) === null, "Non-positive years must fail closed");
  assert(calculateSipFutureValue(Number.NaN, 12, 10) === null, "Non-finite monthly contribution must fail closed");
  assert(buildSipSummary(5000, 12, 10).estimatedReturns === buildSipSummary(5000, 12, 10).futureValue - 600000, "Estimated returns must stay futureValue minus invested");
});

runValidation("EMI", () => {
  const summary = buildEmiSummary(5000000, 8.5, 240);
  assertFields(summary, ["principal", "months", "monthlyEmi", "totalInterest", "totalRepayment"], "EMI");
  assertNonNegative(summary.monthlyEmi, "EMI monthly value");
  assert(summary.totalRepayment >= summary.principal, "EMI repayment should cover principal");
  assert(nearlyEqual(summary.monthlyEmi, 43391.16166828), "EMI standard vector");
  assert(nearlyEqual(calculateEmi(120000, 0, 1), 10000), "EMI zero-rate handling");
  assert(nearlyEqual(calculateEmi(100000, 10, 1), 8791.588723), "EMI short-tenure vector");
  assert(calculateEmiFromMonths(-1, 8.5, 12) === null, "EMI negative principal guard");
  assert(calculateEmiFromMonths(10000000, 20, 360) !== null, "EMI high-value case");
});

runValidation("FD", () => {
  const maturity = compoundValue(500000, 7, 5, 4);
  assertNonNegative(maturity, "FD maturity");
  assert(nearlyEqual(maturity, 707389.0978779), "FD quarterly five-year vector");
  assert(nearlyEqual(compoundValue(500000, 7, 1, 4), 535929.5156445), "FD quarterly one-year vector");
  assert(compoundValue(500000, 0, 5, 4) === 500000, "FD zero-rate vector");
  assertFiniteNumber(compoundValue(10000000, 12, 10, 12), "FD high-value maturity");
  assert(compoundValue(-1, 7, 5, 4) < 0, "Negative FD input is not a valid UI-supported case");
});

runValidation("PPF", () => {
  const result = calculatePpfEstimate({
    annualContribution: 150000,
    illustrativeAnnualRate: 7.1,
    contributionYears: 15,
  });
  assertFields(result, ["estimatedBalance", "totalContributed", "interestEarned", "annualContribution"], "PPF");
  assertNonNegative(result.estimatedBalance, "PPF estimated balance");
  assert(Math.round(result.estimatedBalance) === 4068209, "PPF ₹1,50,000 / 15-year / 7.1% vector");
  assert(calculatePpfEstimate({
    annualContribution: 150000,
    illustrativeAnnualRate: 0,
    contributionYears: 15,
  }).estimatedBalance === 2250000, "PPF zero-rate vector");
  assert(calculatePpfEstimate({
    annualContribution: 0,
    illustrativeAnnualRate: 7.1,
    contributionYears: 15,
  }).estimatedBalance === 0, "PPF zero contribution handling");
  assertFiniteNumber(result.estimatedBalance, "PPF estimated balance must be finite");
});

runValidation("Retirement", () => {
  const result = calculateRetirementEstimate(RETIREMENT_DEFAULTS);
  assertFields(result, [
    "valid",
    "validationErrors",
    "yearsToRetirement",
    "monthsToRetirement",
    "monthlyExpenseAtRetirement",
    "retirementYears",
    "monthsInRetirement",
    "primaryRequiredCorpus",
    "projectedExistingCorpus",
    "shortfall",
    "surplus",
    "monthlyContributionRequired",
    "simple25xComparison",
    "assumptions",
  ], "Retirement");
  assert(result.valid === true, "Retirement default estimate must be valid");
  [
    result.monthlyExpenseAtRetirement,
    result.primaryRequiredCorpus,
    result.projectedExistingCorpus,
    result.shortfall,
    result.surplus,
    result.monthlyContributionRequired,
    result.simple25xComparison,
  ].forEach((value) => assertNonNegative(value, "Retirement output"));
  assert(
    nearlyEqual(
      result.simple25xComparison,
      result.monthlyExpenseAtRetirement * 12 * 25,
    ),
    "Retirement 25× comparison identity",
  );
  assert(result.shortfall === 0 || result.monthlyContributionRequired > 0, "Retirement shortfall contribution relationship");
  const equalAges = calculateRetirementEstimate({
    ...RETIREMENT_DEFAULTS,
    currentAge: 50,
    retirementAge: 50,
  });
  assert(equalAges.valid === false, "Retirement equal ages must be invalid");
  const invertedAges = calculateRetirementEstimate({
    ...RETIREMENT_DEFAULTS,
    currentAge: 55,
    retirementAge: 40,
  });
  assert(invertedAges.valid === false, "Retirement inverted ages must be invalid");
  const zeroRates = calculateRetirementEstimate({
    ...RETIREMENT_DEFAULTS,
    preRetirementInflationRate: 0,
    preRetirementReturnRate: 0,
    retirementInflationRate: 0,
    postRetirementReturnRate: 0,
  });
  assert(zeroRates.valid === true, "Retirement zero-rate combination must remain valid");
  assertFiniteNumber(zeroRates.primaryRequiredCorpus, "Retirement zero-rate corpus");
});

runValidation("Goal Planner", () => {
  const result = calculateGoalProjection(5000000, 200000, 15000, 12, 10);
  assertFields(result, ["projected", "gap", "savingsFv", "sipFv"], "Goal Planner");
  assertNonNegative(result.projected, "Goal Planner projected value");
  assert(nearlyEqual(result.projected, 4145163.52419384), "Goal Planner default vector");
  assert(result.gap > 0, "Goal Planner shortfall vector");
  assert(calculateGoalProjection(3000000, 200000, 15000, 12, 10).gap < 0, "Goal Planner surplus vector");
  assert(
    nearlyEqual(calculateGoalProjection(5000000, 0, 15000, 12, 10).projected, 3485086.1452791),
    "Goal Planner zero-savings vector",
  );
  assert(
    Math.abs(calculateGoalProjection(result.projected + 0.5, 200000, 15000, 12, 10).gap) <= 1,
    "Goal Planner on-target tolerance vector",
  );
  assertFiniteNumber(futureValueOfMonthlyDeposits(500000, 30, 40), "Goal Planner high-value case");
});

runValidation("CAGR", () => {
  const cagr = calculateCagr(100000, 250000, 5);
  assertFiniteNumber(cagr, "CAGR");
  assert(nearlyEqual(cagr, 20.11244339814313), "CAGR growth vector");
  assert(nearlyEqual(calculateCagr(100000, 60000, 5), -9.711954855256577), "CAGR decline vector");
  assert(calculateCagr(100000, 100000, 5) === 0, "CAGR unchanged vector");
  assert(calculateCagr(0, 250000, 5) === null, "CAGR invalid beginning-value vector");
  assert(calculateCagr(100000, 250000, 0) === null, "CAGR invalid-duration vector");
});

runValidation("Lumpsum", () => {
  const futureValue = 500000 * (1.12 ** 10);
  assertNonNegative(futureValue, "Lumpsum future value");
  assert(nearlyEqual(futureValue, 1552924.104), "Lumpsum standard vector");
  assert(500000 * (1 + 0) ** 10 === 500000, "Lumpsum zero-rate vector");
  assert(500000 * (1.12 ** 1) === 560000, "Lumpsum one-year vector");
  assertFiniteNumber(50000000 * (1.3 ** 40), "Lumpsum high-value case");
});

runValidation("RD", () => {
  const maturity = futureValueOfMonthlyDeposits(5000, 7, 5);
  assertNonNegative(maturity, "RD maturity");
  assert(nearlyEqual(maturity, 360052.6345386), "RD five-year vector");
  assert(nearlyEqual(futureValueOfMonthlyDeposits(5000, 7, 1), 62324.3768525), "RD one-year vector");
  assert(futureValueOfMonthlyDeposits(5000, 0, 5) === 300000, "RD zero-rate vector");
  assertFiniteNumber(futureValueOfMonthlyDeposits(100000, 12, 10), "RD high-value case");
});

runValidation("SWP", () => {
  const result = calculateSwp(5000000, 25000, 10, 15);
  const monthlyRate = 10 / 12 / 100;
  const months = 15 * 12;
  const growthFactor = (1 + monthlyRate) ** months;
  const expectedRemaining = 5000000 * growthFactor - 25000 * ((growthFactor - 1) / monthlyRate);
  assertFields(
    result,
    ["totalWithdrawal", "remainingValue", "netInvestmentChange", "monthsSustained", "depletedEarly"],
    "SWP",
  );
  assertNonNegative(result.totalWithdrawal, "SWP total withdrawal");
  assertNonNegative(result.remainingValue, "SWP remaining value");
  assertFiniteNumber(result.netInvestmentChange, "SWP net investment change");
  assert(result.totalWithdrawal === 4500000, "SWP default total-withdrawal vector");
  assert(nearlyEqual(result.remainingValue, expectedRemaining), "SWP default remaining-value vector");
  assert(result.monthsSustained === 180 && !result.depletedEarly, "SWP default tenure-survival vector");

  const zeroRate = calculateSwp(5000000, 25000, 0, 15);
  assert(zeroRate.totalWithdrawal === 4500000, "SWP zero-rate total-withdrawal vector");
  assert(zeroRate.remainingValue === 500000, "SWP zero-rate remaining-value vector");

  const firstMonthDepletion = calculateSwp(100000, 100000, 0, 5);
  assert(firstMonthDepletion.remainingValue === 0, "SWP first-month depletion balance");
  assert(firstMonthDepletion.totalWithdrawal === 100000, "SWP never withdraws beyond available funds");
  assert(firstMonthDepletion.monthsSustained === 1, "SWP first-month depletion duration");

  const nearDepletion = calculateSwp(5000000, 55000, 10, 15);
  assert(nearDepletion.remainingValue === 0 && nearDepletion.depletedEarly, "SWP near-depletion state");
  assert(nearDepletion.monthsSustained === 171, "SWP near-depletion duration vector");
  assert(nearDepletion.totalWithdrawal <= 9405000, "SWP near-depletion withdrawal cap");
});

runValidation("Inflation", () => {
  const futureCost = 100000 * (1.06 ** 10);
  const result = { futureCost, increase: futureCost - 100000 };
  assertFields(result, ["futureCost", "increase"], "Inflation");
  assertNonNegative(result.futureCost, "Inflation future cost");
  assert(nearlyEqual(futureCost, 179084.76965428557), "Inflation 6%-for-10-years vector");
  assert(nearlyEqual(100000 * (1.01 ** 10), 110462.21254112045), "Inflation 1%-for-10-years vector");
  assert(100000 * (1.06 ** 1) === 106000, "Inflation one-year vector");
  assert(100000 * (1 + 0) ** 10 === 100000, "Inflation zero-rate handling");
  assertFiniteNumber(50000000 * (1.12 ** 40), "Inflation high-value case");
});

runValidation("Gratuity", () => {
  const eligible = calculateGratuityEstimate({
    lastDrawnStatutoryWages: 50000,
    completedYears: 5,
    additionalMonths: 0,
  });
  assertFields(eligible, ["qualifyingYears", "uncappedGratuity", "statutoryGratuity", "estimatedGratuity", "lastDrawnStatutoryWages"], "Gratuity");
  assert(eligible.eligibleUnderGeneralRule === true, "Gratuity five-year general eligibility");
  assertNonNegative(eligible.estimatedGratuity, "Gratuity eligible output");
  assert(nearlyEqual(eligible.uncappedGratuity, (50000 * 15 * 5) / 26), "Gratuity 15/26 monthly-rated formula");
  assert(!Object.hasOwn(eligible, "lastDrawnBasicPlusDA"), "Gratuity engine input is statutory wages, not Basic + DA");

  const belowFive = calculateGratuityEstimate({
    lastDrawnStatutoryWages: 50000,
    completedYears: 4,
    additionalMonths: 0,
  });
  assert(belowFive.eligibleUnderGeneralRule === false, "Gratuity below-five-year handling");
  assert(belowFive.estimatedGratuity === null, "Gratuity must not present a payable amount below five years");

  const sixMonths = calculateGratuityEstimate({
    lastDrawnStatutoryWages: 50000,
    completedYears: 10,
    additionalMonths: 6,
  });
  assert(sixMonths.qualifyingYears === 10, "Gratuity exactly 6 additional months must not add a year");

  const sevenMonths = calculateGratuityEstimate({
    lastDrawnStatutoryWages: 50000,
    completedYears: 10,
    additionalMonths: 7,
  });
  assert(sevenMonths.qualifyingYears === 11, "Gratuity more than 6 additional months must add one year");

  const capped = calculateGratuityEstimate({
    lastDrawnStatutoryWages: 500000,
    completedYears: 40,
    additionalMonths: 0,
  });
  assert(capped.statutoryGratuity === 2000000, "Gratuity statutory ceiling");
  assertFiniteNumber(capped.uncappedGratuity, "Gratuity high-value case");
});

runValidation("EPF", () => {
  const result = calculateEpfEstimate({
    monthlyPFWages: 30000,
    currentBalance: 200000,
    annualInterestRate: 8.25,
    years: 20,
  });
  assertFields(result, ["projectedBalance", "totalEpfContributions", "interestEarned", "contributionWage", "employerEPS", "employerEPF"], "EPF");
  assert(result.contributionWage === 25000, "EPF above-ceiling wages must use ₹25,000");
  assert(result.employeeEPF === 3000, "EPF employee contribution at the ceiling");
  assert(result.employerTotal === 3000, "EPF employer total at the ceiling");
  assert(result.employerEPS === 2083, "EPF EPS diversion at the ceiling");
  assert(result.employerEPF === 917, "EPF residual employer share at the ceiling");
  assert(result.monthlyEpfEnteringCorpus === 3917, "EPF corpus contribution must exclude EPS");
  assert(result.annualInterestRate === 8.25, "EPF illustrative rate fixture");
  Object.values(result).forEach((value) => {
    if (typeof value === "number") assertNonNegative(value, "EPF output");
  });
  assertFiniteNumber(result.projectedBalance, "EPF projected balance");
});

runValidation("NPS", () => {
  const result = calculateNpsEstimate({
    monthlyContribution: 5000,
    illustrativeAnnualReturnPercent: 10,
    currentAge: 30,
    exitAge: 60,
    annuityAllocationPercent: 20,
    illustrativeAnnuityRatePercent: 6,
  });
  assertFields(result, ["projectedCorpus", "totalContributed", "annuityAllocation", "illustrativeLumpSum", "illustrativeMonthlyAnnuity"], "NPS");
  assert(result.valid, "NPS default case must be valid");
  assert(result.totalContributed === 1800000, "NPS default contributions must be ₹18,00,000");
  assert(nearlyEqual(result.projectedCorpus, 11396626.62, 0.02), "NPS default corpus vector");
  assert(result.exitIllustrationApplies, "NPS default corpus must apply the >₹12 lakh split");
  assertNonNegative(result.projectedCorpus, "NPS projected corpus");
  assert(!calculateNpsEstimate({ monthlyContribution: 5000, illustrativeAnnualReturnPercent: 10, currentAge: 60, exitAge: 50 }).valid, "NPS inverted ages must be invalid");
  const highValue = calculateNpsEstimate({
    monthlyContribution: 200000,
    illustrativeAnnualReturnPercent: 14,
    currentAge: 18,
    exitAge: 70,
  });
  assertFiniteNumber(highValue.projectedCorpus, "NPS high-value case");
});

runValidation("Home Loan Eligibility", () => {
  const result = calculateLoanEligibility({
    monthlyIncome: 100000,
    existingMonthlyObligations: 10000,
    annualInterestRate: 8.5,
    tenureMonths: 240,
    foirPercent: 50,
  });
  assertFields(result, ["estimatedAvailableEmi", "estimatedEligibleLoan", "foirPercent", "status"], "Home Loan Eligibility");
  assert(result.valid, "Home Loan Eligibility normal case must be valid");
  assert(result.estimatedAvailableEmi === 40000, "Home Loan Eligibility default available EMI must be ₹40,000");
  assertNonNegative(result.estimatedEligibleLoan, "Home Loan Eligibility output");
  assert(!calculateLoanEligibility({ monthlyIncome: -1, annualInterestRate: 8.5, tenureMonths: 240 }).valid, "Home Loan negative income guard");
});

runValidation("Loan Prepayment", () => {
  const result = calculateLoanPrepayment(3000000, 9, 15, 200000);
  assert(result.valid, "Loan Prepayment standard case must be valid");
  assertFields(result, ["interestSaved", "newOutstanding", "revisedImpact"], "Loan Prepayment");
  assertNonNegative(result.interestSaved, "Loan Prepayment interest saved");
  assert(nearlyEqual(result.interestSaved, 505637.0886611219), "Loan Prepayment standard interest saved");
  assert(result.revisedImpact === "1.9 years saved", "Loan Prepayment standard impact");
  assert(calculateLoanPrepayment(3000000, 9, 15, 3000000).newOutstanding === 0, "Loan Prepayment full-payment handling");
  assert(calculateLoanPrepayment(3000000, 9, 15, 3000000).revisedImpact === "Loan fully closed", "Loan Prepayment full close label");
});

runValidation("GST", () => {
  const add = calculateGstEstimate({ amount: 10000, gstRatePercent: 18, mode: "add" });
  const extract = calculateGstEstimate({ amount: 11800, gstRatePercent: 18, mode: "extract" });
  [add, extract].forEach((result) => {
    assert(result.valid === true, "GST production result must be valid");
    assertFields(result, ["taxableValue", "gstAmount", "invoiceValue"], "GST");
    ["taxableValue", "gstAmount", "invoiceValue"].forEach((field) => {
      assertNonNegative(result[field], `GST ${field}`);
    });
  });
  assert(add.gstAmount === 1800, "GST add 18% on ₹10,000 must be ₹1,800");
  assert(add.invoiceValue === 11800, "GST add invoice value must be ₹11,800");
  assert(nearlyEqual(extract.taxableValue, 10000), "GST extract must recover taxable value");
  assert(nearlyEqual(extract.gstAmount, 1800), "GST extract must recover GST ₹1,800");
  assert(!nearlyEqual(extract.gstAmount, 11800 * 18 / 100), "GST extract must not use inclusive × rate / 100");
});

runValidation("Income Tax", () => {
  const oldRegime = calculateIncomeTaxEstimate({
    annualSalaryIncome: 1200000,
    eligibleDeductions: 0,
    regime: INCOME_TAX_REGIMES.OLD,
  });
  const newRegime = calculateIncomeTaxEstimate({
    annualSalaryIncome: 1200000,
    regime: INCOME_TAX_REGIMES.NEW,
  });
  [oldRegime, newRegime].forEach((result) => {
    assertFields(result, ["taxableIncome", "estimatedTax", "rebate", "marginalRelief", "cess"], "Income Tax");
    assertNonNegative(result.estimatedTax, "Income Tax output");
    assertNonNegative(result.taxableIncome, "Income Tax taxable income");
    assertNonNegative(result.marginalRelief, "Income Tax marginal relief");
  });
  assert(newRegime.standardDeduction === 75000, "Income Tax new-regime salary standard deduction");
  assert(oldRegime.standardDeduction === 50000, "Income Tax old-regime salary standard deduction");
  assert(newRegime.estimatedTax === 0, "Income Tax eligible new-regime ₹12,00,000 salary vector");
  assert(oldRegime.estimatedTax > 0, "Income Tax old-regime ₹12,00,000 salary vector");
  assert(calculateIncomeTaxEstimate({ annualSalaryIncome: 0, regime: INCOME_TAX_REGIMES.NEW }).estimatedTax === 0, "Income Tax zero-income handling");
  const justOverRebate = calculateIncomeTaxEstimate({
    annualSalaryIncome: 1200001 + 75000,
    regime: INCOME_TAX_REGIMES.NEW,
  });
  assert(justOverRebate.rebate === 0, "Income Tax ordinary 87A rebate must stop above ₹12,00,000 taxable");
  assert(justOverRebate.marginalRelief > 0, "Income Tax must apply centralized 87A marginal relief just above ₹12,00,000");
  assert(justOverRebate.estimatedTax !== null, "Income Tax must present a complete total after 87A marginal relief");
});

runValidation("HRA", () => {
  const result = calculateHraEstimate({
    monthlyBasicSalary: 50000,
    monthlyQualifyingDA: 0,
    monthlyHraReceived: 20000,
    monthlyRentPaid: 18000,
    residenceCategory: HRA_CITY_CATEGORY_50,
  });
  assertFields(result, ["estimatedMonthlyExemption", "monthlyTaxableHra", "rule279Salary"], "HRA");
  Object.values([result.estimatedMonthlyExemption, result.monthlyTaxableHra, result.rule279Salary]).forEach((value) => {
    assertNonNegative(value, "HRA output");
  });
  assert(result.estimatedMonthlyExemption === 13000, "HRA rent-limb monthly vector");
  assert(result.monthlyTaxableHra === 7000, "HRA rent-limb taxable vector");
  assert(calculateHraEstimate({
    monthlyBasicSalary: 50000,
    monthlyHraReceived: 0,
    monthlyRentPaid: 18000,
    residenceCategory: HRA_CITY_CATEGORY_50,
  }).estimatedMonthlyExemption === 0, "HRA zero-received handling");
});

runValidation("Compound Interest", () => {
  const principal = 100000;
  const rate = 8;
  const years = 10;
  const maturityAmount = compoundValue(principal, rate, years, 12);
  const result = { maturityAmount, interestEarned: maturityAmount - principal };
  assertFields(result, ["maturityAmount", "interestEarned"], "Compound Interest");
  Object.values(result).forEach((value) => assertNonNegative(value, "Compound Interest output"));
  assert(nearlyEqual(compoundValue(principal, rate, years, 1), 215892.4997272789), "Compound yearly vector");
  assert(nearlyEqual(compoundValue(principal, rate, years, 2), 219112.31236625195), "Compound half-yearly vector");
  assert(nearlyEqual(compoundValue(principal, rate, years, 4), 220803.96636031207), "Compound quarterly vector");
  assert(nearlyEqual(maturityAmount, 221964.02218683582), "Compound monthly vector");
  assert(compoundValue(principal, 0, years, 12) === principal, "Compound zero-rate vector");
});

runValidation("Formatting helpers", () => {
  assert(formatCurrency(123456.7).includes("₹"), "Currency formatting must include INR symbol");
  assert(parseIntegerInput("₹1,23,456") === 123456, "Integer parsing should strip formatting");
  assert(parseDecimalInput("8.5%") === 8.5, "Decimal parsing should preserve decimal rates");
  assert(parseFormattedInput("", "percent") === null, "Empty percent input should be null");
});

console.log("\nAll calculator validations passed.");
