/**
 * Educational advanced-investment illustration.
 *
 * Two ledgers stay separate so each follows its calculation convention:
 *
 *   Lump sum — compounded once per year:
 *     FV = lumpSum × (1 + annualReturn/100)^years
 *
 *   SIP — beginning-of-month contributions, nominal monthly rate
 *   r = annualReturn/12/100, matching the existing SIP calculator:
 *     FV = monthly × [((1 + r)^n − 1) / r] × (1 + r)
 *     FV = monthly × n                         when r = 0
 *
 *   Step-up — after each completed 12 months, the next year's monthly
 *   amount is the previous monthly amount × (1 + stepUp/100).
 *   The first 12 contributions stay at the starting monthly amount.
 *   A one-year illustration therefore does not apply a step-up.
 *   Each stepped year is a 12-month beginning-of-month SIP, then that
 *   year-end value compounds monthly for the months still remaining.
 *
 *   Purchasing power — nominal future value ÷ (1 + inflation/100)^years.
 *
 * Results keep full floating-point precision. This is an illustration
 * under constant assumptions, not a prediction of future performance.
 */

import {
  ADVANCED_INVESTMENT_DEFAULTS,
  ADVANCED_INVESTMENT_INFLATION_LABEL,
  ADVANCED_INVESTMENT_INPUT_LIMITS,
  ADVANCED_INVESTMENT_INPUT_SHAPE_MESSAGE,
  ADVANCED_INVESTMENT_INVALID_INPUT,
  ADVANCED_INVESTMENT_INVALID_RANGE,
  ADVANCED_INVESTMENT_INVALID_YEARS,
  ADVANCED_INVESTMENT_LUMP_SUM_LABEL,
  ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW,
  ADVANCED_INVESTMENT_OVERFLOW_MESSAGE,
  ADVANCED_INVESTMENT_PRECISION_NOTE,
  ADVANCED_INVESTMENT_RETURN_LABEL,
  ADVANCED_INVESTMENT_SCOPE_NOTE,
  ADVANCED_INVESTMENT_SIP_LABEL,
  ADVANCED_INVESTMENT_STEP_UP_LABEL,
  ADVANCED_INVESTMENT_YEARS_LABEL,
  formatAdvancedInvestmentNumberError,
  formatAdvancedInvestmentRangeError,
  formatAdvancedInvestmentYearsError,
} from "./advancedInvestmentRules.js";

const CONVENTIONS = Object.freeze({
  lumpSumCompounding: "annual",
  sipContributionTiming: "beginning-of-month",
  monthlyRateConvention: "nominal-annual-return-divided-by-12",
  stepUpTiming: "after-each-completed-12-months",
  stepUpBase: "previous-monthly-amount",
  inflationAdjustment: "todays-purchasing-power",
  illustrativeOnly: true,
  precision: "full",
});

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizeSignedZero(value) {
  return value === 0 ? 0 : value;
}

export function nominalMonthlyRate(annualReturnPercent) {
  return annualReturnPercent / 12 / 100;
}

export function lumpSumFutureValue(lumpSum, annualReturnPercent, years) {
  const annualRate = annualReturnPercent / 100;
  return lumpSum * Math.pow(1 + annualRate, years);
}

/**
 * Level beginning-of-month SIP. Same expression as the existing SIP calculator.
 */
export function levelSipFutureValue(monthlySip, annualReturnPercent, years) {
  if (monthlySip === 0 || years === 0) return 0;
  const months = years * 12;
  const monthlyRate = nominalMonthlyRate(annualReturnPercent);
  if (monthlyRate === 0) return monthlySip * months;
  return (
    monthlySip *
    (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate))
  );
}

/**
 * Monthly amount for a 0-based year index. Year 0 is the starting amount.
 */
export function steppedSipMonthlyAmount(monthlySip, annualStepUpPercent, yearIndex) {
  if (yearIndex <= 0 || annualStepUpPercent === 0) return monthlySip;
  return monthlySip * Math.pow(1 + annualStepUpPercent / 100, yearIndex);
}

/**
 * SIP future value after `years`, with a step-up only once each prior
 * block of 12 contributions has been completed.
 */
export function stepUpSipFutureValue(
  monthlySip,
  annualReturnPercent,
  annualStepUpPercent,
  years,
) {
  if (monthlySip === 0 || years === 0) return 0;
  if (annualStepUpPercent === 0) {
    return levelSipFutureValue(monthlySip, annualReturnPercent, years);
  }

  const monthlyRate = nominalMonthlyRate(annualReturnPercent);
  let total = 0;

  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    const monthlyAmount = steppedSipMonthlyAmount(monthlySip, annualStepUpPercent, yearIndex);
    const valueAtYearEnd = levelSipFutureValue(monthlyAmount, annualReturnPercent, 1);
    const monthsRemaining = (years - yearIndex - 1) * 12;
    if (monthsRemaining === 0 || monthlyRate === 0) {
      total += valueAtYearEnd;
    } else {
      total += valueAtYearEnd * Math.pow(1 + monthlyRate, monthsRemaining);
    }
  }

  return total;
}

export function valueInTodaysPurchasingPower(nominalFutureValue, inflationPercent, years) {
  const deflator = Math.pow(1 + inflationPercent / 100, years);
  if (!Number.isFinite(deflator) || deflator === 0) return Number.NaN;
  return nominalFutureValue / deflator;
}

function emptyEstimate() {
  return {
    lumpSumFutureValue: null,
    sipFutureValue: null,
    futureValue: null,
    totalSipInvested: null,
    totalInvested: null,
    estimatedGain: null,
    inflationAdjustedValue: null,
    totalMonths: null,
    yearlySchedule: [],
  };
}

function buildAssumptions(received, inputs) {
  return {
    ...CONVENTIONS,
    received,
    inputs,
    scopeNote: ADVANCED_INVESTMENT_SCOPE_NOTE,
    precisionNote: ADVANCED_INVESTMENT_PRECISION_NOTE,
  };
}

function invalidResult(validationErrors, received) {
  return {
    valid: false,
    validationErrors,
    ...emptyEstimate(),
    assumptions: buildAssumptions(received, null),
  };
}

function readField(rawInput, key, fallback) {
  if (!Object.prototype.hasOwnProperty.call(rawInput, key) || rawInput[key] === undefined) {
    return fallback;
  }
  return rawInput[key];
}

function validateNumberField(value, label, limits) {
  if (!isFiniteNumber(value)) {
    return {
      code: ADVANCED_INVESTMENT_INVALID_INPUT,
      message: formatAdvancedInvestmentNumberError(label),
    };
  }
  if (value < limits.min || value > limits.max) {
    return {
      code: ADVANCED_INVESTMENT_INVALID_RANGE,
      message: formatAdvancedInvestmentRangeError(label, limits.min, limits.max),
    };
  }
  return null;
}

function validateYears(value) {
  const limits = ADVANCED_INVESTMENT_INPUT_LIMITS.years;
  if (!isFiniteNumber(value)) {
    return {
      code: ADVANCED_INVESTMENT_INVALID_INPUT,
      message: formatAdvancedInvestmentNumberError(ADVANCED_INVESTMENT_YEARS_LABEL),
    };
  }
  if (!Number.isInteger(value) || value < limits.min || value > limits.max) {
    return {
      code: ADVANCED_INVESTMENT_INVALID_YEARS,
      message: formatAdvancedInvestmentYearsError(limits.min, limits.max),
    };
  }
  return null;
}

function collectInputErrors(fields, years) {
  const errors = [];
  fields.forEach((field) => {
    const error = validateNumberField(field.value, field.label, field.limits);
    if (error) errors.push(error);
  });
  const yearsError = validateYears(years);
  if (yearsError) errors.push(yearsError);
  return errors;
}

function buildYearlySchedule(inputs) {
  const {
    lumpSum,
    monthlySip,
    annualReturnPercent,
    years,
    annualStepUpPercent,
    inflationPercent,
  } = inputs;

  const rows = [];
  let lumpSumOpening = lumpSum;
  let sipOpening = 0;
  let openingBalance = lumpSum;
  let cumulativeSipContributed = 0;

  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    const year = yearIndex + 1;
    const sipMonthlyAmount = steppedSipMonthlyAmount(
      monthlySip,
      annualStepUpPercent,
      yearIndex,
    );
    const sipContributed = sipMonthlyAmount * 12;
    const lumpSumClosing = lumpSumFutureValue(lumpSum, annualReturnPercent, year);
    const sipClosing = stepUpSipFutureValue(
      monthlySip,
      annualReturnPercent,
      annualStepUpPercent,
      year,
    );
    const closingBalance = lumpSumClosing + sipClosing;
    const lumpSumGrowth = lumpSumClosing - lumpSumOpening;
    const sipGrowth = sipClosing - sipOpening - sipContributed;
    const estimatedGrowth = closingBalance - openingBalance - sipContributed;
    cumulativeSipContributed += sipContributed;

    rows.push({
      year,
      openingBalance,
      lumpSumOpening,
      sipOpening,
      sipMonthlyAmount,
      sipContributed,
      lumpSumGrowth,
      sipGrowth,
      estimatedGrowth,
      lumpSumClosing,
      sipClosing,
      closingBalance,
      closingBalanceInTodaysPurchasingPower: valueInTodaysPurchasingPower(
        closingBalance,
        inflationPercent,
        year,
      ),
      cumulativeSipContributed,
      cumulativeInvested: lumpSum + cumulativeSipContributed,
    });

    lumpSumOpening = lumpSumClosing;
    sipOpening = sipClosing;
    openingBalance = closingBalance;
  }

  return rows;
}

function scheduleIsFinite(rows) {
  return rows.every((row) =>
    Object.values(row).every((value) => Number.isFinite(value)),
  );
}

export function calculateAdvancedInvestmentEstimate(rawInput = {}) {
  if (rawInput === null || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return invalidResult(
      [
        {
          code: ADVANCED_INVESTMENT_INVALID_INPUT,
          message: ADVANCED_INVESTMENT_INPUT_SHAPE_MESSAGE,
        },
      ],
      rawInput,
    );
  }

  const received = {
    lumpSum: readField(rawInput, "lumpSum", ADVANCED_INVESTMENT_DEFAULTS.lumpSum),
    monthlySip: readField(rawInput, "monthlySip", ADVANCED_INVESTMENT_DEFAULTS.monthlySip),
    annualReturnPercent: readField(
      rawInput,
      "annualReturnPercent",
      ADVANCED_INVESTMENT_DEFAULTS.annualReturnPercent,
    ),
    years: readField(rawInput, "years", ADVANCED_INVESTMENT_DEFAULTS.years),
    annualStepUpPercent: readField(
      rawInput,
      "annualStepUpPercent",
      ADVANCED_INVESTMENT_DEFAULTS.annualStepUpPercent,
    ),
    inflationPercent: readField(
      rawInput,
      "inflationPercent",
      ADVANCED_INVESTMENT_DEFAULTS.inflationPercent,
    ),
  };

  const errors = collectInputErrors(
    [
      {
        value: received.lumpSum,
        label: ADVANCED_INVESTMENT_LUMP_SUM_LABEL,
        limits: ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum,
      },
      {
        value: received.monthlySip,
        label: ADVANCED_INVESTMENT_SIP_LABEL,
        limits: ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip,
      },
      {
        value: received.annualReturnPercent,
        label: ADVANCED_INVESTMENT_RETURN_LABEL,
        limits: ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent,
      },
      {
        value: received.annualStepUpPercent,
        label: ADVANCED_INVESTMENT_STEP_UP_LABEL,
        limits: ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent,
      },
      {
        value: received.inflationPercent,
        label: ADVANCED_INVESTMENT_INFLATION_LABEL,
        limits: ADVANCED_INVESTMENT_INPUT_LIMITS.inflationPercent,
      },
    ],
    received.years,
  );

  if (errors.length > 0) {
    return invalidResult(errors, received);
  }

  const inputs = {
    lumpSum: normalizeSignedZero(received.lumpSum),
    monthlySip: normalizeSignedZero(received.monthlySip),
    annualReturnPercent: normalizeSignedZero(received.annualReturnPercent),
    years: received.years,
    annualStepUpPercent: normalizeSignedZero(received.annualStepUpPercent),
    inflationPercent: normalizeSignedZero(received.inflationPercent),
  };

  const yearlySchedule = buildYearlySchedule(inputs);
  const lastYear = yearlySchedule[yearlySchedule.length - 1];
  const headline = [
    lastYear.lumpSumClosing,
    lastYear.sipClosing,
    lastYear.closingBalance,
    lastYear.cumulativeSipContributed,
    lastYear.cumulativeInvested,
    lastYear.closingBalance - lastYear.cumulativeInvested,
    lastYear.closingBalanceInTodaysPurchasingPower,
  ];

  if (!scheduleIsFinite(yearlySchedule) || headline.some((value) => !Number.isFinite(value))) {
    return invalidResult(
      [
        {
          code: ADVANCED_INVESTMENT_NUMERICAL_OVERFLOW,
          message: ADVANCED_INVESTMENT_OVERFLOW_MESSAGE,
        },
      ],
      received,
    );
  }

  return {
    valid: true,
    validationErrors: [],
    lumpSumFutureValue: lastYear.lumpSumClosing,
    sipFutureValue: lastYear.sipClosing,
    futureValue: lastYear.closingBalance,
    totalSipInvested: lastYear.cumulativeSipContributed,
    totalInvested: lastYear.cumulativeInvested,
    estimatedGain: lastYear.closingBalance - lastYear.cumulativeInvested,
    inflationAdjustedValue: lastYear.closingBalanceInTodaysPurchasingPower,
    totalMonths: inputs.years * 12,
    yearlySchedule,
    assumptions: {
      ...buildAssumptions(received, inputs),
      monthlyRate: nominalMonthlyRate(inputs.annualReturnPercent),
    },
  };
}
