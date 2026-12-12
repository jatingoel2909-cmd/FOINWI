/**
 * Shared SIP formula helpers.
 * Single source of truth for the production SIP calculator.
 * Beginning-of-month contributions, monthly compounding. No rounding.
 */

/**
 * Calculate SIP future value from monthly contribution, annual rate (%), and years.
 * Returns null for invalid inputs. Handles zero return safely.
 */
export function calculateSipFutureValue(monthlyContribution, annualRate, years) {
  const monthly = Number(monthlyContribution);
  const rate = Number(annualRate);
  const y = Number(years);

  if (!Number.isFinite(monthly) || !Number.isFinite(rate) || !Number.isFinite(y)) {
    return null;
  }
  if (monthly <= 0 || y <= 0 || rate < 0) {
    return null;
  }

  const months = y * 12;
  const monthlyRate = rate / 12 / 100;

  const futureValue =
    monthlyRate === 0
      ? monthly * months
      : monthly *
        (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
          (1 + monthlyRate));

  return Number.isFinite(futureValue) ? futureValue : null;
}

/**
 * Build a full SIP summary using the production calculator formula.
 */
export function buildSipSummary(monthlyContribution, annualRate, years) {
  const monthly = Number(monthlyContribution);
  const rate = Number(annualRate);
  const y = Number(years);
  const futureValue = calculateSipFutureValue(monthly, rate, y);

  if (futureValue === null) {
    return null;
  }

  const months = y * 12;
  const investedAmount = monthly * months;
  const estimatedReturns = futureValue - investedAmount;

  return {
    monthlyContribution: monthly,
    annualRate: rate,
    years: y,
    months,
    futureValue,
    investedAmount,
    estimatedReturns,
  };
}
