/**
 * Validation for EMI prepayment engine.
 * Run: node scripts/validatePrepayment.js
 */

import { buildEmiSummary, calculateEmiFromMonths } from "../src/utils/emiFormula.js";
import {
  analyzeLumpSumPrepayment,
  analyzeMonthlyPrepayment,
  buildPrepaymentTimeline,
  estimateSameEmiPrepayment,
  getBaselineEmi,
  monthsToPayOff,
  simulateAmortization,
} from "../src/utils/prepaymentEngine.js";
import { formatCurrency } from "../src/utils/calculatorFormat.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function nearlyEqual(a, b, eps = 1) {
  return Math.abs(a - b) <= eps;
}

// --- Monthly prepayment ---
const monthly = analyzeMonthlyPrepayment({
  principal: 5000000,
  annualRate: 8.5,
  tenureMonths: 240,
  extraMonthly: 5000,
});
console.log("\n=== Monthly prepayment ₹50L @ 8.5% + ₹5,000 extra ===");
assert(monthly.valid, "Monthly prepayment should be valid");
console.log(
  `New payoff: ${monthly.newPayoffMonths} months | Saved: ${monthly.monthsSaved} months | Interest saved: ${formatCurrency(monthly.interestSaved)}`,
);
assert(monthly.newPayoffMonths < 240, "Extra payment should shorten tenure");
assert(monthly.interestSaved > 0, "Extra payment should save interest");
assert(
  monthly.totalRepaymentDifference > 0,
  "Total repayment should fall with prepayment",
);
assert(
  monthly.summaryStatements.some((s) => s.includes("save approximately")),
  "Summary should include educational interest-saved wording",
);

// --- Zero extra payment ---
const zeroExtra = analyzeMonthlyPrepayment({
  principal: 5000000,
  annualRate: 8.5,
  tenureMonths: 240,
  extraMonthly: 0,
});
console.log("\n=== Zero extra payment ===");
assert(zeroExtra.valid, "Zero extra should still be valid");
assert(zeroExtra.monthsSaved === 0, "Zero extra should not save months");
assert(
  nearlyEqual(zeroExtra.interestSaved, 0, 2),
  "Zero extra should not materially save interest",
);
assert(
  zeroExtra.newPayoffMonths === 240,
  "Zero extra payoff should match original tenure",
);

// --- Large extra payment ---
const largeExtra = analyzeMonthlyPrepayment({
  principal: 500000,
  annualRate: 12,
  tenureMonths: 60,
  extraMonthly: 100000,
});
console.log("\n=== Large extra payment ===");
assert(largeExtra.valid, "Large extra should be valid");
assert(largeExtra.newPayoffMonths < 12, "Large extra should pay off quickly");
assert(largeExtra.monthsSaved > 40, "Large extra should save many months");

// --- Lump-sum prepayment ---
const lump = analyzeLumpSumPrepayment({
  principal: 5000000,
  annualRate: 8.5,
  tenureMonths: 240,
  prepaymentAmount: 500000,
  afterYears: 2,
});
console.log("\n=== Lump-sum ₹5L after 2 years ===");
assert(lump.valid, "Lump-sum prepayment should be valid");
console.log(
  `Remaining principal: ${formatCurrency(lump.remainingPrincipal)} | New tenure after: ${lump.newTenureMonths} months | Interest saved: ${formatCurrency(lump.interestSaved)}`,
);
assert(lump.remainingPrincipal > 0, "Should leave some remaining principal");
assert(
  lump.remainingPrincipal < lump.remainingPrincipalBeforePrepayment,
  "Lump sum should reduce remaining principal",
);
assert(lump.monthsSaved > 0, "Lump sum should reduce overall tenure");
assert(lump.interestSaved > 0, "Lump sum should save interest");
assert(
  lump.remainingInterest >= 0 && lump.remainingInterest < lump.originalTotalInterest,
  "Remaining interest should be below original total interest",
);

// --- Invalid values ---
console.log("\n=== Invalid values ===");
assert(
  !analyzeMonthlyPrepayment({
    principal: -1,
    annualRate: 8.5,
    tenureMonths: 240,
    extraMonthly: 1000,
  }).valid,
  "Negative principal should be invalid",
);
assert(
  !analyzeMonthlyPrepayment({
    principal: 1000000,
    annualRate: -1,
    tenureMonths: 120,
    extraMonthly: 1000,
  }).valid,
  "Negative rate should be invalid",
);
assert(
  !analyzeLumpSumPrepayment({
    principal: 1000000,
    annualRate: 10,
    tenureMonths: 120,
    prepaymentAmount: 100000,
    afterYears: 20,
  }).valid,
  "Prepayment after loan end should be invalid",
);
assert(
  !analyzeMonthlyPrepayment({
    principal: 1000000,
    annualRate: 10,
    tenureMonths: 0,
    extraMonthly: 1000,
  }).valid,
  "Zero tenure should be invalid",
);

// --- Timeline ---
const timeline = buildPrepaymentTimeline({
  originalMonths: 240,
  newMonths: 180,
});
assert(timeline.monthsReduced === 60, "Timeline should report 60 months reduced");
assert(timeline.originalBarPercent === 100, "Longer bar should be 100%");
assert(timeline.newBarPercent === 75, "Shorter bar should be 75%");

// --- Formula reuse ---
console.log("\n=== Formula reuse ===");
const emiShared = calculateEmiFromMonths(5000000, 8.5, 240);
const emiEngine = getBaselineEmi(5000000, 8.5, 240);
const summary = buildEmiSummary(5000000, 8.5, 240);
assert(emiShared !== null && emiEngine !== null && summary !== null, "Baseline EMI required");
assert(
  Math.abs(emiShared - emiEngine) < 1e-9,
  "getBaselineEmi must match calculateEmiFromMonths",
);
assert(
  Math.abs(monthly.originalMonthlyEmi - summary.monthlyEmi) < 1e-9,
  "Monthly analysis must reuse shared EMI",
);
assert(
  Math.abs(lump.monthlyEmi - summary.monthlyEmi) < 1e-9,
  "Lump-sum analysis must reuse shared EMI",
);

const zeroRateMonths = monthsToPayOff(120000, 0, 10000);
assert(zeroRateMonths === 12, "Zero-rate payoff months should be principal/payment");

const zeroRateSim = simulateAmortization({
  principal: 120000,
  annualRate: 0,
  monthlyPayment: 10000,
});
assert(zeroRateSim?.paidOff && zeroRateSim.monthsPaid === 12, "Zero-rate sim should pay off in 12");

console.log("\n=== Same-EMI outstanding prepayment ===");

function independentAmortize(principal, annualRate, monthlyPayment, maxMonths = 1200) {
  const monthlyRate = annualRate / 12 / 100;
  let balance = principal;
  let totalInterest = 0;
  let monthsPaid = 0;
  let lastPayment = 0;

  while (balance > 0.5 && monthsPaid < maxMonths) {
    const interest = monthlyRate === 0 ? 0 : balance * monthlyRate;
    if (monthlyPayment <= interest + 1e-9 && balance > 0.5) {
      return null;
    }
    const principalPart = Math.min(balance, monthlyPayment - interest);
    lastPayment = principalPart + interest;
    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;
    monthsPaid += 1;
  }

  if (balance > 0 && balance <= 0.5) {
    lastPayment += balance;
    balance = 0;
  }

  return { monthsPaid, totalInterest, lastPayment, paidOff: balance <= 0.5 };
}

function independentSameEmi(outstanding, annualRate, years, prepayment) {
  const tenureMonths = years * 12;
  const monthlyEmi = calculateEmiFromMonths(outstanding, annualRate, tenureMonths);
  const original = independentAmortize(outstanding, annualRate, monthlyEmi, tenureMonths + 2);
  const newOutstanding = Math.max(0, outstanding - prepayment);
  if (newOutstanding <= 0.5) {
    return {
      monthlyEmi,
      originalInterest: original.totalInterest,
      newInterest: 0,
      newMonths: 0,
      monthsSaved: original.monthsPaid,
      interestSaved: original.totalInterest,
      lastPayment: 0,
    };
  }
  const next = independentAmortize(newOutstanding, annualRate, monthlyEmi, tenureMonths + 2);
  return {
    monthlyEmi,
    originalInterest: original.totalInterest,
    newInterest: next.totalInterest,
    newMonths: next.monthsPaid,
    monthsSaved: original.monthsPaid - next.monthsPaid,
    interestSaved: original.totalInterest - next.totalInterest,
    lastPayment: next.lastPayment,
  };
}

function closedFormNewInterest(result) {
  if (result.newMonths === 0) return 0;
  return result.monthlyEmi * result.newMonths - result.newOutstanding;
}

const cases = [
  { name: "zero-interest", outstanding: 3000000, annualRate: 0, years: 15, prepayment: 200000 },
  { name: "no-prepayment", outstanding: 3000000, annualRate: 9, years: 15, prepayment: 0 },
  { name: "partial-small", outstanding: 1000000, annualRate: 8, years: 10, prepayment: 10000 },
  { name: "partial-default", outstanding: 3000000, annualRate: 9, years: 15, prepayment: 200000 },
  { name: "full-repayment", outstanding: 3000000, annualRate: 9, years: 15, prepayment: 3000000 },
  { name: "over-repayment", outstanding: 3000000, annualRate: 9, years: 15, prepayment: 3500000 },
  { name: "partial-final", outstanding: 100000, annualRate: 12, years: 1, prepayment: 50000 },
];

for (const sample of cases) {
  const result = estimateSameEmiPrepayment(sample);
  const independent = independentSameEmi(sample.outstanding, sample.annualRate, sample.years, sample.prepayment);
  assert(result.valid, `${sample.name} should be valid`);
  assert(nearlyEqual(result.interestSaved, independent.interestSaved, 0.01), `${sample.name} interest saved must match independent amortization`);
  assert(result.monthsSaved === independent.monthsSaved, `${sample.name} months saved must match independent amortization`);
  assert(result.newMonths === independent.newMonths, `${sample.name} remaining months must match independent amortization`);
  assert(result.interestSaved >= 0, `${sample.name} interest saved must not be negative`);
  assert(result.monthsSaved >= 0, `${sample.name} months saved must not be negative`);
  if (result.newMonths > 0) {
    assert(independent.lastPayment <= result.monthlyEmi + 0.01, `${sample.name} final installment must not exceed EMI`);
    assert(
      result.newInterest < closedFormNewInterest(result) - 0.01 || nearlyEqual(independent.lastPayment, result.monthlyEmi, 0.05),
      `${sample.name} must not charge a full final EMI unless the last installment is a full EMI`,
    );
  }
}

const zeroInterest = estimateSameEmiPrepayment({
  outstanding: 3000000,
  annualRate: 0,
  years: 15,
  prepayment: 200000,
});
assert(zeroInterest.interestSaved === 0, "Zero interest cannot save interest");
assert(zeroInterest.monthsSaved === 12, "Zero-interest ₹2,00,000 prepayment should remove 12 EMIs");
assert(zeroInterest.revisedImpact === "1 year saved", "12 months saved should use the singular year");
assert(zeroInterest.newOutstanding === 2800000, "Zero-interest balance should fall by the prepayment");

const zeroPrepayment = estimateSameEmiPrepayment({
  outstanding: 3000000,
  annualRate: 9,
  years: 15,
  prepayment: 0,
});
assert(zeroPrepayment.interestSaved === 0, "Zero prepayment should not save interest");
assert(zeroPrepayment.monthsSaved === 0, "Zero prepayment should not change tenure");
assert(zeroPrepayment.revisedImpact === "0 months saved", "Zero prepayment should not report a negative month count");
assert(zeroPrepayment.newMonths === 180, "Zero prepayment should keep the original 180 months");

const smallPrepayment = estimateSameEmiPrepayment({
  outstanding: 1000000,
  annualRate: 8,
  years: 10,
  prepayment: 10000,
});
assert(nearlyEqual(smallPrepayment.interestSaved, 12129.755703659728, 0.01), "₹10,000 prepayment on ₹10,00,000 should save about ₹12,130");
assert(smallPrepayment.monthsSaved === 1, "Small prepayment should save 1 month");
assert(smallPrepayment.revisedImpact === "1 month saved", "One month saved should be singular");
assert(smallPrepayment.newInterest < closedFormNewInterest(smallPrepayment) - 1, "Partial final EMI must be below a full final EMI");

const secondSmall = estimateSameEmiPrepayment({
  outstanding: 3000000,
  annualRate: 9,
  years: 15,
  prepayment: 10000,
});
assert(nearlyEqual(secondSmall.interestSaved, 28321.233405690175, 0.01), "₹10,000 prepayment on ₹30,00,000 should save about ₹28,321");
assert(secondSmall.revisedImpact === "1 month saved", "Second small prepayment should say 1 month saved");

const largePrepayment = estimateSameEmiPrepayment({
  outstanding: 3000000,
  annualRate: 9,
  years: 15,
  prepayment: 200000,
});
assert(nearlyEqual(largePrepayment.interestSaved, 505637.0886611219, 0.01), "₹2,00,000 prepayment should save about ₹5,05,637");
assert(largePrepayment.monthsSaved === 23, "Default prepayment should save 23 months");
assert(largePrepayment.revisedImpact === "1.9 years saved", "23 months saved should stay 1.9 years");
assert(largePrepayment.newInterest < closedFormNewInterest(largePrepayment) - 1, "Large prepayment must not charge a full final EMI");

const partialFinal = estimateSameEmiPrepayment({
  outstanding: 100000,
  annualRate: 12,
  years: 1,
  prepayment: 50000,
});
assert(partialFinal.newMonths === 6, "₹50,000 prepayment on a 12-month loan should leave 6 months");
assert(nearlyEqual(partialFinal.interestSaved, 4893.174279035082, 0.01), "Partial-final one-year case should save about ₹4,893");
assert(partialFinal.monthlyEmi * partialFinal.newMonths - partialFinal.newOutstanding - partialFinal.newInterest > 1000, "The unused part of the final EMI should be material");

const oldClosedFormSaved = (() => {
  const months = 180;
  const emi = calculateEmiFromMonths(3000000, 9, months);
  const originalInterest = emi * months - 3000000;
  const newOutstanding = 2800000;
  const newMonths = Math.ceil(
    Math.log(emi / (emi - newOutstanding * (9 / 12 / 100))) / Math.log(1 + 9 / 12 / 100),
  );
  const newInterest = emi * newMonths - newOutstanding;
  return Math.max(0, originalInterest - newInterest);
})();
assert(largePrepayment.interestSaved > oldClosedFormSaved + 1, "Amortized savings must exceed the old full-final-EMI estimate");

const earlyPayoff = estimateSameEmiPrepayment({
  outstanding: 3000000,
  annualRate: 9,
  years: 15,
  prepayment: 3500000,
});
assert(earlyPayoff.fullyClosed, "Prepayment above outstanding should close the loan");
assert(earlyPayoff.newOutstanding === 0, "Closed loan should show no outstanding balance");
assert(earlyPayoff.newInterest === 0, "Closed loan should charge no further interest");
assert(earlyPayoff.revisedImpact === "Loan fully closed", "Closed loan should use the existing label");
assert(nearlyEqual(earlyPayoff.interestSaved, 2477039.5544736674, 0.01), "Closing the loan should save the interest on the original schedule");

assert(!estimateSameEmiPrepayment({ outstanding: -1, annualRate: 9, years: 15, prepayment: 200000 }).valid, "Negative outstanding should be invalid");
assert(!estimateSameEmiPrepayment({ outstanding: 3000000, annualRate: -1, years: 15, prepayment: 200000 }).valid, "Negative rate should be invalid");
assert(!estimateSameEmiPrepayment({ outstanding: 3000000, annualRate: 9, years: 0, prepayment: 200000 }).valid, "Zero tenure should be invalid");
assert(!estimateSameEmiPrepayment({ outstanding: 3000000, annualRate: 9, years: 15, prepayment: -1 }).valid, "Negative prepayment should be invalid");
assert(!estimateSameEmiPrepayment({ outstanding: Number.NaN, annualRate: 9, years: 15, prepayment: 200000 }).valid, "Non-finite outstanding should be invalid");

const roundedDisplay = Math.round(largePrepayment.interestSaved);
assert(roundedDisplay === 505637, "Displayed rupee rounding of the default case should stay ₹5,05,637");

console.log("\nAll prepayment validations passed.");
