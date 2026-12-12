/**
 * Shadow-only trusted calculator execution.
 * EMI and SIP. Uses existing FOINWI engines. Never invokes a model.
 */

import { buildEmiSummary } from "../../utils/emiFormula.js";
import { buildSipSummary } from "../../utils/sipFormula.js";
import { EMI_HANDOFF_LIMITS, SIP_HANDOFF_LIMITS } from "./calculatorHandoff.js";

export const TRUSTED_CALCULATOR_RESULT_KIND = "trusted-calculator-result";
export const TRUSTED_EMI_ENGINE = "foinwi-emi";
export const TRUSTED_SIP_ENGINE = "foinwi-sip";

function inRange(value, limits) {
  return Number.isFinite(value) && value >= limits.min && value <= limits.max;
}

export function isEligibleTrustedEmiHandoff(handoff) {
  if (!handoff || typeof handoff !== "object" || Array.isArray(handoff)) return false;
  if (handoff.kind !== "calculator-handoff") return false;
  if (handoff.resourceId !== "emi") return false;
  if (handoff.intentId !== "loan-emi") return false;
  if (handoff.actionType !== "CALCULATE") return false;
  if (!Array.isArray(handoff.missingInputs) || handoff.missingInputs.length !== 0) return false;
  if (!Array.isArray(handoff.invalidInputs) || handoff.invalidInputs.length !== 0) return false;

  const inputs = handoff.providedInputs;
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) return false;

  const principal = Number(inputs.principal);
  const annualInterestRate = Number(inputs.annualInterestRate);
  const years = Number(inputs.years);

  return inRange(principal, EMI_HANDOFF_LIMITS.principal)
    && inRange(annualInterestRate, EMI_HANDOFF_LIMITS.annualInterestRate)
    && inRange(years, EMI_HANDOFF_LIMITS.years);
}

export function isEligibleTrustedSipHandoff(handoff) {
  if (!handoff || typeof handoff !== "object" || Array.isArray(handoff)) return false;
  if (handoff.kind !== "calculator-handoff") return false;
  if (handoff.resourceId !== "sip") return false;
  if (handoff.intentId !== "invest-sip") return false;
  if (handoff.actionType !== "CALCULATE") return false;
  if (!Array.isArray(handoff.missingInputs) || handoff.missingInputs.length !== 0) return false;
  if (!Array.isArray(handoff.invalidInputs) || handoff.invalidInputs.length !== 0) return false;

  const inputs = handoff.providedInputs;
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) return false;

  const monthlyContribution = Number(inputs.monthlyContribution);
  const assumedAnnualReturn = Number(inputs.assumedAnnualReturn);
  const years = Number(inputs.years);

  return inRange(monthlyContribution, SIP_HANDOFF_LIMITS.monthlyContribution)
    && inRange(assumedAnnualReturn, SIP_HANDOFF_LIMITS.assumedAnnualReturn)
    && inRange(years, SIP_HANDOFF_LIMITS.years);
}

export function executeTrustedCalculator(handoff, options = {}) {
  if (isEligibleTrustedEmiHandoff(handoff)) {
    const principal = Number(handoff.providedInputs.principal);
    const annualInterestRate = Number(handoff.providedInputs.annualInterestRate);
    const years = Number(handoff.providedInputs.years);
    const months = years * 12;
    const summarize = typeof options.buildEmiSummary === "function"
      ? options.buildEmiSummary
      : buildEmiSummary;

    try {
      const summary = summarize(principal, annualInterestRate, months);
      if (!summary || typeof summary !== "object" || Array.isArray(summary)) return null;

      const monthlyEmi = summary.monthlyEmi;
      const totalInterest = summary.totalInterest;
      const totalRepayment = summary.totalRepayment;
      if (![monthlyEmi, totalInterest, totalRepayment].every(Number.isFinite)) return null;

      return {
        kind: TRUSTED_CALCULATOR_RESULT_KIND,
        resourceId: "emi",
        engine: TRUSTED_EMI_ENGINE,
        inputs: {
          principal,
          annualInterestRate,
          years,
          months,
        },
        result: {
          monthlyEmi,
          totalInterest,
          totalRepayment,
        },
        illustrative: true,
      };
    } catch {
      return null;
    }
  }

  if (!isEligibleTrustedSipHandoff(handoff)) return null;

  const monthlyContribution = Number(handoff.providedInputs.monthlyContribution);
  const assumedAnnualReturn = Number(handoff.providedInputs.assumedAnnualReturn);
  const years = Number(handoff.providedInputs.years);
  const summarize = typeof options.buildSipSummary === "function"
    ? options.buildSipSummary
    : buildSipSummary;

  try {
    const summary = summarize(monthlyContribution, assumedAnnualReturn, years);
    if (!summary || typeof summary !== "object" || Array.isArray(summary)) return null;

    const months = summary.months;
    const futureValue = summary.futureValue;
    const investedAmount = summary.investedAmount;
    const estimatedReturns = summary.estimatedReturns;
    if (![months, futureValue, investedAmount, estimatedReturns].every(Number.isFinite)) return null;

    return {
      kind: TRUSTED_CALCULATOR_RESULT_KIND,
      resourceId: "sip",
      engine: TRUSTED_SIP_ENGINE,
      inputs: {
        monthlyContribution,
        assumedAnnualReturn,
        years,
        months,
      },
      result: {
        futureValue,
        investedAmount,
        estimatedReturns,
      },
      illustrative: true,
    };
  } catch {
    return null;
  }
}
