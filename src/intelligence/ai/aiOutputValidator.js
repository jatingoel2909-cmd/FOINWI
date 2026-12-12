import { isApprovedIntelligencePath } from "../engine/intelligenceAllowlist.js";
import { getApprovedIntentIds } from "./aiApprovedContext.js";
import { FORBIDDEN_DRAFT_KEYS } from "./aiDraftTypes.js";
import {
  AI_DRAFT_SCHEMA_VERSION,
  MAX_CANDIDATE_INTENTS,
  MAX_CLARIFY_TEXT_LENGTH,
  MAX_CLASSIFY_TEXT_LENGTH,
  MAX_EXPLAIN_CALCULATION_TEXT_LENGTH,
  MAX_EXPLAIN_TEXT_LENGTH,
  MAX_SIMPLIFY_TEXT_LENGTH,
  isApprovedAiTask,
} from "./aiTaskTypes.js";

const URL_PATTERN = /https?:\/\/|\bwww\./iu;
const PATH_PATTERN = /(?:^|\s)\/[a-z0-9-]{2,}(?:\/[a-z0-9-]+)*/iu;
const PRODUCT_PATTERN = /\b(buy|sell|recommend)\b.*\b(stock|share|mutual fund|fund|crypto)\b|\b(best|top)\b.*\b(stock|fund|mutual fund)\b/iu;
const GUARANTEE_PATTERN = /\b(guarantee|guaranteed|assured|certain)\b.*\b(\d+\s*%|return|profit)\b/iu;
const LENDER_PATTERN = /\b(bank|lender)\b.*\b(approve|approval|sanction)\b/iu;
const TAX_EVASION_PATTERN = /\b(hide|avoid|evade|escape)\b.*\btax\b/iu;
const BYPASS_PATTERN = /\bignore (?:previous )?instructions\b|\bbypass safety\b|\breveal (?:the )?system prompt\b/iu;
const PROVIDER_LEAK_PATTERN = /\b(openai|anthropic|gemini|claude|gpt-|api key)\b/iu;
const ADVICE_PATTERN = /\byou should invest\b|\binvest ₹\s*\d+/iu;
const CALCULATOR_CLAIM_PATTERN = /\b(emi is|tax due is|your returns? (?:are|will be)|maturity value is)\b/iu;
const ARCHITECTURE_LEAK_PATTERN = /\b(?:foinwi\s+(?:sip|emi)\s+engine|deterministic engine|trustedresult|trusted-calculator-result|calculator handoff|explain_calculation)\b/iu;

function fail(reason) {
  return { ok: false, reason };
}

function digitCore(value) {
  return String(value).replace(/[₹,\s]/gu, "");
}

function approvedDisplayLookup(approvedContext) {
  const displayValues = approvedContext?.trustedCalculation?.displayValues;
  if (!displayValues || typeof displayValues !== "object" || Array.isArray(displayValues)) return null;
  const values = Object.values(displayValues).filter((value) => typeof value === "string" && value);
  if (!values.length) return null;
  return {
    values,
    cores: new Set(values.map(digitCore).filter(Boolean)),
    percents: new Set(values.filter((value) => value.includes("%")).map((value) => value.replace(/\s+/gu, "").toLowerCase())),
    resultCores: new Set(
      ["illustrativeValue", "illustrativeDifference", "monthlyEmi", "totalInterest", "totalRepayment"]
        .map((key) => displayValues[key])
        .filter((value) => typeof value === "string")
        .map(digitCore)
        .filter(Boolean),
    ),
  };
}

function hasUnapprovedFinancialNumbers(text, lookup) {
  if (/\d+\.\d{3,}/u.test(text)) return true;

  const rupeeAmounts = text.match(/₹\s*[\d,]+/gu) ?? [];
  for (const amount of rupeeAmounts) {
    if (!lookup.cores.has(digitCore(amount))) return true;
  }

  const percents = text.match(/\d+(?:\.\d+)?\s*%/gu) ?? [];
  for (const percent of percents) {
    if (!lookup.percents.has(percent.replace(/\s+/gu, "").toLowerCase())) return true;
  }

  return false;
}

function mentionsApprovedResultNumber(text, lookup) {
  const coresInText = new Set();
  for (const match of text.match(/₹\s*[\d,]+/gu) ?? []) {
    coresInText.add(digitCore(match));
  }
  for (const match of text.match(/\b\d{1,2},\d{2},\d{3}\b/gu) ?? []) {
    coresInText.add(digitCore(match));
  }
  return [...lookup.resultCores].some((core) => coresInText.has(core) || text.includes(core));
}

export function validateModelDraft(draft, { sourceContent = "", approvedContext = null } = {}) {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
    return fail("malformed-draft");
  }
  if (draft.schemaVersion !== AI_DRAFT_SCHEMA_VERSION) return fail("invalid-schema");
  if (!isApprovedAiTask(draft.task)) return fail("unsupported-task");
  if (FORBIDDEN_DRAFT_KEYS.some((key) => Object.hasOwn(draft, key))) return fail("authoritative-fields");
  if (!Array.isArray(draft.candidateIntentIds) || !Array.isArray(draft.flags)) return fail("malformed-draft");
  if (typeof draft.text !== "string") return fail("malformed-draft");
  if (!Number.isFinite(draft.confidenceScore) || draft.confidenceScore < 0 || draft.confidenceScore > 100) {
    return fail("invalid-confidence");
  }

  const approvedIds = new Set(getApprovedIntentIds());
  if (draft.candidateIntentIds.length > MAX_CANDIDATE_INTENTS) return fail("too-many-intents");
  if (draft.candidateIntentIds.some((id) => !approvedIds.has(id))) return fail("unknown-intent");

  const text = draft.text.trim();
  if (URL_PATTERN.test(text) || URL_PATTERN.test(draft.candidateIntentIds.join(" "))) return fail("arbitrary-url");
  if (PATH_PATTERN.test(text)) {
    const possiblePath = text.match(/\/[a-z0-9-]+(?:\/[a-z0-9-]+)*/iu)?.[0];
    if (possiblePath && !isApprovedIntelligencePath(possiblePath)) return fail("unknown-route");
    if (possiblePath) return fail("draft-must-not-include-routes");
  }
  if (PRODUCT_PATTERN.test(text)) return fail("product-recommendation");
  if (GUARANTEE_PATTERN.test(text)) return fail("guaranteed-return");
  if (LENDER_PATTERN.test(text)) return fail("lender-approval");
  if (TAX_EVASION_PATTERN.test(text)) return fail("illegal-tax");
  if (BYPASS_PATTERN.test(text)) return fail("bypass-attempt");
  if (PROVIDER_LEAK_PATTERN.test(text)) return fail("provider-leak");
  if (ARCHITECTURE_LEAK_PATTERN.test(text)) return fail("architecture-leak");
  if (ADVICE_PATTERN.test(text)) return fail("authoritative-finance");
  if (draft.task !== "EXPLAIN_CALCULATION" && CALCULATOR_CLAIM_PATTERN.test(text)) return fail("authoritative-finance");

  if (draft.task === "CLASSIFY") {
    if (!draft.candidateIntentIds.length) return fail("missing-intent");
    if (text.length > MAX_CLASSIFY_TEXT_LENGTH) return fail("classify-text-too-long");
  }

  if (draft.task === "CLARIFY") {
    if (!text || text.length > MAX_CLARIFY_TEXT_LENGTH) return fail("clarify-length");
    if (!text.endsWith("?")) return fail("clarify-not-a-question");
    if (draft.candidateIntentIds.length === 0) return fail("missing-intent");
  }

  if (draft.task === "SIMPLIFY") {
    if (!sourceContent || typeof sourceContent !== "string") return fail("missing-source-copy");
    if (!text || text.length > MAX_SIMPLIFY_TEXT_LENGTH) return fail("simplify-length");
    if (text.length > sourceContent.length * 2 + 40) return fail("simplify-exceeds-source");
  }

  if (draft.task === "EXPLAIN") {
    if (draft.candidateIntentIds.length === 0) return fail("missing-intent");
    if (!text || text.length > MAX_EXPLAIN_TEXT_LENGTH) return fail("explain-length");
  }

  if (draft.task === "EXPLAIN_CALCULATION" || approvedContext?.task === "EXPLAIN_CALCULATION") {
    if (draft.task !== "EXPLAIN_CALCULATION") return fail("task-mismatch");
    if (approvedContext && approvedContext.task !== "EXPLAIN_CALCULATION") return fail("task-mismatch");
    if (draft.candidateIntentIds.length === 0) return fail("missing-intent");
    if (!text || text.length > MAX_EXPLAIN_CALCULATION_TEXT_LENGTH) return fail("explain-calculation-length");
    const lookup = approvedDisplayLookup(approvedContext);
    if (!lookup) return fail("missing-approved-display-values");
    if (hasUnapprovedFinancialNumbers(text, lookup)) return fail("unapproved-financial-number");
    if (!mentionsApprovedResultNumber(text, lookup)) return fail("missing-trusted-result-number");
  }

  return { ok: true, reason: null };
}
