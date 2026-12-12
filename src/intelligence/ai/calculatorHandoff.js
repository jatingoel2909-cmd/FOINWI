/**
 * Shadow-only SIP/EMI calculator handoff.
 * Detects, parses, and records inputs. Never calculates a result.
 */

import { getGuideResourceById } from "../guide/guideResources.js";

export const CALCULATOR_HANDOFF_KIND = "calculator-handoff";
export const CALCULATOR_HANDOFF_REASON = "deterministic-calculator-handoff";

export const SIP_HANDOFF_LIMITS = Object.freeze({
  monthlyContribution: { min: 500, max: 1000000 },
  assumedAnnualReturn: { min: 0, max: 30 },
  years: { min: 1, max: 40 },
});

export const EMI_HANDOFF_LIMITS = Object.freeze({
  principal: { min: 100000, max: 10000000 },
  annualInterestRate: { min: 0, max: 20 },
  years: { min: 1, max: 30 },
});

const SIP_FIELDS = Object.freeze(["monthlyContribution", "assumedAnnualReturn", "years"]);
const EMI_FIELDS = Object.freeze(["principal", "annualInterestRate", "years"]);

const EDUCATIONAL_EXCLUSION_PATTERN =
  /\b(?:what(?:\s+actually)?\s+is|what\s+are|what\s+does|why\s+(?:does|do|would|is|are)|how\s+does|how\s+do|meaning\s+of|explain)\b/iu;

const CALCULATION_LANGUAGE_PATTERN =
  /\b(?:calculate|show me(?:\s+my)?|value after|what would|what could|how much\s+(?:could|would|can|will)|maturity value|projected)\b/iu;

function normalizeHandoffQuery(query = "") {
  return String(query)
    .replace(/[₹]/gu, " rs ")
    .replace(/\b(?:rs\.?|inr)\b/giu, " rs ")
    .replace(/,/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

function overlaps(start, end, spans) {
  return spans.some((span) => start < span.end && end > span.start);
}

function collectMatches(text, pattern, mapMatch) {
  const items = [];
  const regex = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
  let match = regex.exec(text);
  while (match) {
    items.push({
      start: match.index,
      end: match.index + match[0].length,
      ...mapMatch(match),
    });
    match = regex.exec(text);
  }
  return items;
}

function parseFiniteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function inRange(value, limits) {
  return Number.isFinite(value) && value >= limits.min && value <= limits.max;
}

export function isEducationalCalculatorQuery(query = "") {
  return EDUCATIONAL_EXCLUSION_PATTERN.test(normalizeHandoffQuery(query));
}

function hasCompleteCalculatorShape(normalized) {
  const hasYears = /\d+\s+years?\b/u.test(normalized) || /\d+\s+months?\b/u.test(normalized);
  const hasRate = /\d+(?:\.\d+)?\s*%/u.test(normalized) || /\d+(?:\.\d+)?\s*percent\b/u.test(normalized);
  const hasAmount = /\brs\s+\d+/u.test(normalized)
    || /\d+(?:\.\d+)?\s*(?:lakhs?|l|crore|cr|k)\b/u.test(normalized)
    || /\d+\s*(?:monthly|every month|per month)\b/u.test(normalized);
  return hasYears && hasRate && hasAmount;
}

export function detectCalculatorResource(query = "") {
  const normalized = normalizeHandoffQuery(query);
  if (!normalized) return null;

  const educational = isEducationalCalculatorQuery(normalized);
  const calculationLanguage = CALCULATION_LANGUAGE_PATTERN.test(normalized);
  const structured = hasCompleteCalculatorShape(normalized);
  if (educational && !calculationLanguage && !structured) return null;
  if (!calculationLanguage && !structured) return null;

  if (/\bemi\b/u.test(normalized)) return "emi";
  if (/\bsip\b/u.test(normalized)) return "sip";
  if (/\binvest\b/u.test(normalized) && /\bmonthly\b/u.test(normalized)) return "sip";
  if (/\bmonthly\b/u.test(normalized) && /\bbecome\b/u.test(normalized)) return "sip";
  return null;
}

function extractStructuredTokens(normalized) {
  const spans = [];
  const rates = [
    ...collectMatches(
      normalized,
      /(\d+(?:\.\d+)?)\s*%/u,
      (match) => ({ kind: "rate", value: parseFiniteNumber(match[1]) }),
    ),
    ...collectMatches(
      normalized,
      /(\d+(?:\.\d+)?)\s*percent\b/u,
      (match) => ({ kind: "rate", value: parseFiniteNumber(match[1]) }),
    ),
  ].filter((item) => item.value !== null);
  spans.push(...rates);

  const years = collectMatches(
    normalized,
    /(\d+)\s+years?\b/u,
    (match) => ({ kind: "years", value: Number.parseInt(match[1], 10) }),
  ).filter((item) => Number.isInteger(item.value));
  spans.push(...years);

  const months = collectMatches(
    normalized,
    /(\d+)\s+months?\b/u,
    (match) => {
      const monthCount = Number.parseInt(match[1], 10);
      if (!Number.isInteger(monthCount) || monthCount <= 0 || monthCount % 12 !== 0) return { kind: "skip", value: null };
      return { kind: "years", value: monthCount / 12 };
    },
  ).filter((item) => item.kind === "years");
  spans.push(...months);

  const crore = collectMatches(
    normalized,
    /(\d+(?:\.\d+)?)\s*(?:crore|cr)\b/u,
    (match) => ({ kind: "amount", value: Math.round(parseFiniteNumber(match[1]) * 10000000) }),
  ).filter((item) => item.value !== null);
  spans.push(...crore);

  const lakh = collectMatches(
    normalized,
    /(\d+(?:\.\d+)?)\s*(?:lakhs?|l)\b/u,
    (match) => ({ kind: "amount", value: Math.round(parseFiniteNumber(match[1]) * 100000) }),
  ).filter((item) => item.value !== null && !overlaps(item.start, item.end, spans));
  spans.push(...lakh);

  const thousands = collectMatches(
    normalized,
    /(\d+(?:\.\d+)?)\s*k\b/u,
    (match) => ({ kind: "amount", value: Math.round(parseFiniteNumber(match[1]) * 1000) }),
  ).filter((item) => item.value !== null && !overlaps(item.start, item.end, spans));
  spans.push(...thousands);

  const rupee = collectMatches(
    normalized,
    /\brs\s+(\d+(?:\.\d+)?)\b/u,
    (match) => ({ kind: "amount", value: Math.round(parseFiniteNumber(match[1])) }),
  ).filter((item) => item.value !== null && !overlaps(item.start, item.end, spans));
  spans.push(...rupee);

  const monthlyBare = collectMatches(
    normalized,
    /(\d+(?:\.\d+)?)\s*(?:monthly|every month|per month)\b/u,
    (match) => ({ kind: "monthly-amount", value: Math.round(parseFiniteNumber(match[1])) }),
  ).filter((item) => item.value !== null && !overlaps(item.start, item.end, spans));
  spans.push(...monthlyBare);

  const investBare = collectMatches(
    normalized,
    /\binvest\s+(\d+(?:\.\d+)?)\b/u,
    (match) => ({ kind: "amount", value: Math.round(parseFiniteNumber(match[1])) }),
  ).filter((item) => item.value !== null && !overlaps(item.start, item.end, spans));
  spans.push(...investBare);

  return spans;
}

function firstValue(tokens, kind) {
  return tokens.find((item) => item.kind === kind)?.value ?? null;
}

function firstAmount(tokens) {
  return tokens.find((item) => item.kind === "amount" || item.kind === "monthly-amount")?.value ?? null;
}

export function parseCalculatorInputs(query = "", resourceId) {
  const normalized = normalizeHandoffQuery(query);
  const tokens = extractStructuredTokens(normalized);
  const years = firstValue(tokens, "years");
  const rate = firstValue(tokens, "rate");

  if (resourceId === "sip") {
    const monthlyContribution = firstValue(tokens, "monthly-amount") ?? firstAmount(tokens);
    return {
      monthlyContribution,
      assumedAnnualReturn: rate,
      years,
    };
  }

  if (resourceId === "emi") {
    return {
      principal: firstAmount(tokens),
      annualInterestRate: rate,
      years,
    };
  }

  return {};
}

function assignValidatedInputs(parsed, fieldLimits) {
  const providedInputs = {};
  const missingInputs = [];
  const invalidInputs = [];

  Object.entries(fieldLimits).forEach(([field, limits]) => {
    const value = parsed[field];
    if (value === null || value === undefined) {
      missingInputs.push(field);
      return;
    }
    if (!inRange(value, limits)) {
      invalidInputs.push(field);
      return;
    }
    providedInputs[field] = value;
  });

  return { providedInputs, missingInputs, invalidInputs };
}

export function buildCalculatorHandoff(query = "") {
  const resourceId = detectCalculatorResource(query);
  if (!resourceId) return null;

  const resource = getGuideResourceById(resourceId);
  if (!resource || resource.type !== "CALCULATE" || typeof resource.path !== "string") return null;

  const intentId = resourceId === "sip" ? "invest-sip" : "loan-emi";
  const fieldLimits = resourceId === "sip" ? SIP_HANDOFF_LIMITS : EMI_HANDOFF_LIMITS;
  const fields = resourceId === "sip" ? SIP_FIELDS : EMI_FIELDS;
  const parsed = parseCalculatorInputs(query, resourceId);
  const assigned = assignValidatedInputs(parsed, fieldLimits);

  return {
    kind: CALCULATOR_HANDOFF_KIND,
    resourceId: resource.resourceId,
    actionType: resource.type,
    path: resource.path,
    intentId,
    providedInputs: assigned.providedInputs,
    missingInputs: fields.filter((field) => assigned.missingInputs.includes(field)),
    invalidInputs: fields.filter((field) => assigned.invalidInputs.includes(field)),
    canCompute: false,
  };
}
