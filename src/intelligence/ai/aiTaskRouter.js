/**
 * Deterministic-first AI eligibility. Never invokes a model.
 * EXPLAIN is Shadow-only and requires an allowlisted concept intent.
 */

import { matchGuideQuery } from "../guide/guideEngine.js";
import { getApprovedIntent } from "./aiApprovedContext.js";
import { buildCalculatorHandoff, CALCULATOR_HANDOFF_REASON } from "./calculatorHandoff.js";
import { getPreModelBlockReason } from "./aiGuardrails.js";

const SIMPLE_NAVIGATION = Object.freeze([
  "sip calculator",
  "emi calculator",
  "explain inflation",
  "explain inflation simply",
  "loan prepayment",
  "income tax",
  "retirement planning",
  "usd to inr",
  "convert usd to inr",
  "financial health score",
  "exchange rate",
  "currency converter",
]);

const SIMPLIFY_SIGNALS = Object.freeze([
  "explain like",
  "like i am completely new",
  "like i'm completely new",
  "i understand nothing",
  "i don't understand",
  "i do not understand",
  "in simple words",
  "in simpler words",
]);

const FINANCIAL_TOKENS = Object.freeze([
  "invest", "loan", "emi", "tax", "sip", "money", "save", "inflation",
  "retirement", "goal", "debt", "insurance", "budget",
]);

const CONCEPT_QUESTION_PATTERN = /\b(?:what(?:\s+actually)?\s+is|what\s+are|what\s+does|why\s+(?:does|do|would|is)|how\s+does|how\s+do|meaning\s+of)\b/iu;

const CALCULATION_REQUEST_PATTERN = /\b(?:calculate|calculator|show me my|value after|after\s+\d+\s+years?|how much\s+(?:will|would|can)|maturity value|projected)\b/iu;

const CONCEPT_INTENT_BY_TOKEN = Object.freeze({
  tenure: "loan-tenure",
  prepayment: "loan-prepayment",
  eligibility: "loan-eligibility",
  compounding: "invest-compounding",
  compound: "invest-compounding",
  inflation: "explain-inflation",
  lumpsum: "invest-lumpsum",
  cagr: "invest-cagr",
  swp: "invest-swp",
  sip: "invest-sip",
  emi: "loan-emi",
  hra: "tax-hra",
  gst: "tax-gst",
  ppf: "deposit-ppf",
  nps: "tax-nps",
  epf: "tax-epf",
  gratuity: "tax-gratuity",
});

const CONCEPT_TOKEN_PRIORITY = Object.freeze(Object.keys(CONCEPT_INTENT_BY_TOKEN));

function wordCount(query) {
  return query.split(/\s+/u).filter(Boolean).length;
}

function includesAny(value, phrases) {
  return phrases.some((phrase) => value.includes(phrase));
}

function routeResult(useAi, task, reason, candidateIntentIds = [], calculatorHandoff = null) {
  const result = { useAi, task, reason, candidateIntentIds };
  if (calculatorHandoff) result.calculatorHandoff = calculatorHandoff;
  return result;
}

function queryTokens(query) {
  return String(query).toLowerCase().match(/[a-z0-9]+/gu) ?? [];
}

function isConceptQuestion(query) {
  return CONCEPT_QUESTION_PATTERN.test(query);
}

function isCalculationRequest(query) {
  return CALCULATION_REQUEST_PATTERN.test(query);
}

function resolveConceptIntentId(query, family) {
  if (!isConceptQuestion(query) || isCalculationRequest(query)) return null;
  const tokens = new Set(queryTokens(query));
  const token = CONCEPT_TOKEN_PRIORITY.find((item) => tokens.has(item));
  if (!token) return null;
  const intentId = CONCEPT_INTENT_BY_TOKEN[token];
  const intent = getApprovedIntent(intentId);
  if (!intent) return null;
  if (family && intent.topic !== family) return null;
  return intent.id;
}

export function routeAiTask(query = "") {
  const trimmed = String(query).replace(/\s+/gu, " ").trim();
  const lowered = trimmed.toLowerCase();
  const blockReason = getPreModelBlockReason(trimmed);
  if (blockReason) {
    return routeResult(false, null, blockReason);
  }

  if (!trimmed) {
    return routeResult(false, null, "empty-query");
  }

  const calculatorHandoff = buildCalculatorHandoff(trimmed);
  if (calculatorHandoff) {
    return routeResult(
      false,
      null,
      CALCULATOR_HANDOFF_REASON,
      calculatorHandoff.intentId ? [calculatorHandoff.intentId] : [],
      calculatorHandoff,
    );
  }

  if (includesAny(lowered, SIMPLE_NAVIGATION) && wordCount(trimmed) <= 8) {
    return routeResult(false, null, "deterministic-simple-navigation");
  }

  const match = matchGuideQuery(trimmed);

  if (match.responseType === "SAFETY") {
    return routeResult(false, null, "safety-refusal");
  }

  if (match.responseType === "SUPPORTED" && match.confidence === "high") {
    if (includesAny(lowered, SIMPLIFY_SIGNALS) && wordCount(trimmed) >= 10) {
      const intentId = match.intent?.id && match.intent.id !== "safety-boundary" ? match.intent.id : null;
      return routeResult(true, "SIMPLIFY", "simplify-approved-copy", intentId ? [intentId] : []);
    }
    return routeResult(false, null, "deterministic-high-confidence");
  }

  const conceptIntentId = resolveConceptIntentId(trimmed, match.family);
  if (conceptIntentId) {
    return routeResult(true, "EXPLAIN", "concept-question", [conceptIntentId]);
  }

  if (match.responseType === "CLARIFY") {
    return routeResult(true, "CLARIFY", "ambiguous-natural-language");
  }

  const looksFinancial = FINANCIAL_TOKENS.some((token) => lowered.includes(token));
  if (looksFinancial && wordCount(trimmed) >= 12) {
    return routeResult(true, "CLASSIFY", "messy-financial-language");
  }

  return routeResult(false, null, "deterministic-fallback");
}
