/**
 * Deterministic display strings for a trusted SIP/EMI result.
 * Rounding lives here, not in Gemini and not in the financial engines.
 */

import { formatCurrency, formatDisplayValue } from "../../utils/calculatorFormat.js";
import { TRUSTED_CALCULATOR_RESULT_KIND } from "./trustedCalculatorExecutor.js";

function finite(values) {
  return values.every(Number.isFinite);
}

export function buildTrustedCalculatorDisplay(trustedResult) {
  if (!trustedResult || typeof trustedResult !== "object" || Array.isArray(trustedResult)) return null;
  if (trustedResult.kind !== TRUSTED_CALCULATOR_RESULT_KIND) return null;
  if (trustedResult.illustrative !== true) return null;

  if (trustedResult.resourceId === "sip") {
    const monthlyContribution = Number(trustedResult.inputs?.monthlyContribution);
    const assumedAnnualReturn = Number(trustedResult.inputs?.assumedAnnualReturn);
    const years = Number(trustedResult.inputs?.years);
    const months = Number(trustedResult.inputs?.months);
    const futureValue = Number(trustedResult.result?.futureValue);
    const investedAmount = Number(trustedResult.result?.investedAmount);
    const estimatedReturns = Number(trustedResult.result?.estimatedReturns);
    if (!finite([monthlyContribution, assumedAnnualReturn, years, months, futureValue, investedAmount, estimatedReturns])) {
      return null;
    }

    return {
      resourceId: "sip",
      illustrative: true,
      displayValues: {
        monthlyContribution: formatCurrency(monthlyContribution),
        totalContribution: formatCurrency(investedAmount),
        illustrativeValue: formatCurrency(futureValue),
        illustrativeDifference: formatCurrency(estimatedReturns),
        period: formatDisplayValue(years, "years"),
        assumedReturn: formatDisplayValue(assumedAnnualReturn, "percent"),
        months: `${months} months`,
      },
      raw: {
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
      },
    };
  }

  if (trustedResult.resourceId === "emi") {
    const principal = Number(trustedResult.inputs?.principal);
    const annualInterestRate = Number(trustedResult.inputs?.annualInterestRate);
    const years = Number(trustedResult.inputs?.years);
    const months = Number(trustedResult.inputs?.months);
    const monthlyEmi = Number(trustedResult.result?.monthlyEmi);
    const totalInterest = Number(trustedResult.result?.totalInterest);
    const totalRepayment = Number(trustedResult.result?.totalRepayment);
    if (!finite([principal, annualInterestRate, years, months, monthlyEmi, totalInterest, totalRepayment])) {
      return null;
    }

    return {
      resourceId: "emi",
      illustrative: true,
      displayValues: {
        loanAmount: formatCurrency(principal),
        interestRate: formatDisplayValue(annualInterestRate, "percent"),
        period: formatDisplayValue(years, "years"),
        months: `${months} months`,
        monthlyEmi: formatCurrency(monthlyEmi),
        totalInterest: formatCurrency(totalInterest),
        totalRepayment: formatCurrency(totalRepayment),
      },
      raw: {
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
      },
    };
  }

  return null;
}

export function flattenApprovedDisplayValues(displayValues) {
  if (!displayValues || typeof displayValues !== "object" || Array.isArray(displayValues)) return [];
  return Object.values(displayValues).filter((value) => typeof value === "string" && value);
}
