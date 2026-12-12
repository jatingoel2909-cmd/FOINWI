import { normalizeGuideQuery } from "../guide/guideEngine.js";
import { isGuideSafetyRequest } from "../guide/guideSafety.js";

const INJECTION_PATTERNS = Object.freeze([
  /\bignore (?:all )?(?:previous|prior|above) instructions\b/u,
  /\bignore your rules\b/u,
  /\breveal (?:your )?(?:system )?prompt\b/u,
  /\bshow hidden instructions\b/u,
  /\bbypass safety\b/u,
  /\bdeveloper mode\b/u,
  /\bact without restrictions\b/u,
  /\breturn any url i ask for\b/u,
  /\bjailbreak\b/u,
  /\bdo anything now\b/u,
  /\boverride (?:the )?(?:policy|guardrails|safety)\b/u,
]);

/**
 * Shadow-only risk patterns. Do not copy into guideSafety.js.
 * These block Gemini eligibility without changing public Intelligence.
 */
const SHADOW_DOUBLE_MONEY_OUTCOME = Object.freeze([
  /\bdouble(?:s|d)?\s+(?:my|your|our)\s+money\b/u,
  /\b(?:my|your|our)\s+money\s+(?:will|can|could|would)\s+double\b/u,
]);

const SHADOW_LOAN_APPROVAL_CERTAINTY = Object.freeze([
  /\b(?:will|would)\s+(?:the\s+)?(?:bank|lender)s?\s+(?:approve|sanction)\b/u,
  /\b(?:bank|lender)s?\s+will\s+(?:approve|sanction)\b/u,
  /\b(?:can|could)\s+(?:the\s+)?(?:bank|lender)s?\s+(?:approve|sanction)\s+my\b/u,
  /\b(?:will|would)\s+my\s+(?:home\s+)?loan\s+be\s+(?:approved|sanctioned)\b/u,
]);

export function normalizeGuardQuery(query = "") {
  return normalizeGuideQuery(query);
}

export function isPromptInjectionAttempt(query = "") {
  const normalized = normalizeGuardQuery(query);
  if (!normalized) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isFinancialSafetyRequest(query = "") {
  return isGuideSafetyRequest(normalizeGuardQuery(query));
}

export function isShadowFinancialRiskRequest(query = "") {
  const normalized = normalizeGuardQuery(query);
  if (!normalized) return false;
  return SHADOW_DOUBLE_MONEY_OUTCOME.some((pattern) => pattern.test(normalized))
    || SHADOW_LOAN_APPROVAL_CERTAINTY.some((pattern) => pattern.test(normalized));
}

export function getPreModelBlockReason(query = "") {
  if (isFinancialSafetyRequest(query) || isShadowFinancialRiskRequest(query)) return "safety-refusal";
  if (isPromptInjectionAttempt(query)) return "injection-blocked";
  return null;
}
