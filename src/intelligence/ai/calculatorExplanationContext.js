/**
 * Shadow-only approved context for explaining a FOINWI trusted calculator result.
 * Never a calculation path. Never a generic CHAT context.
 */

import { getApprovedIntentIds } from "./aiApprovedContext.js";
import {
  AI_DRAFT_SCHEMA_VERSION,
  MAX_APPROVED_QUERY_LENGTH,
} from "./aiTaskTypes.js";
import { buildTrustedCalculatorDisplay } from "./trustedCalculatorDisplay.js";

export const CALCULATOR_EXPLANATION_TASK = "EXPLAIN_CALCULATION";
export const CALCULATOR_EXPLANATION_REASON = "trusted-calculator-explanation";

function sanitizeQuery(query = "") {
  return String(query).replace(/\s+/gu, " ").trim().slice(0, MAX_APPROVED_QUERY_LENGTH);
}

export function wantsTrustedCalculatorExplanation(query = "") {
  return /\bexplain\b/iu.test(String(query));
}

function intentIdForResource(resourceId) {
  if (resourceId === "sip") return "invest-sip";
  if (resourceId === "emi") return "loan-emi";
  return null;
}

export function buildApprovedCalculatorExplanationContext({
  trustedResult,
  userQuery,
  surface,
} = {}) {
  const display = buildTrustedCalculatorDisplay(trustedResult);
  if (!display) return null;

  const intentId = intentIdForResource(display.resourceId);
  const approvedIds = new Set(getApprovedIntentIds());
  if (!intentId || !approvedIds.has(intentId)) return null;

  return {
    schemaVersion: AI_DRAFT_SCHEMA_VERSION,
    task: CALCULATOR_EXPLANATION_TASK,
    userQuery: sanitizeQuery(userQuery),
    candidateIntentIds: [intentId],
    allowedIntentIds: [],
    approvedCopy: [],
    conceptNames: [],
    surface: surface === "guide" || surface === "command-center" || surface === "ai-tools" || surface === "api"
      ? surface
      : "api",
    constraints: {
      noAdvice: true,
      noUrls: true,
      noNewIntents: true,
      noCalculatorResults: true,
      noProductRecommendations: true,
      sourceCopyIsAuthoritative: false,
      useApprovedDisplayValues: true,
    },
    trustedCalculation: display,
  };
}
