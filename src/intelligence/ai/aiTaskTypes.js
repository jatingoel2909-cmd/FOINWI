/**
 * Approved generative-AI tasks. FOINWI remains the financial authority.
 * No generic CHAT task.
 * EXPLAIN is Shadow-only educational wording, not a calculation or advice task.
 * EXPLAIN_CALCULATION is Shadow-only wording of an already computed FOINWI result.
 */

export const AI_DRAFT_SCHEMA_VERSION = "1.0.0";

export const AI_TASKS = Object.freeze(["CLASSIFY", "SIMPLIFY", "CLARIFY", "EXPLAIN", "EXPLAIN_CALCULATION"]);

export const AI_ROUTING_PRINCIPLES = Object.freeze([
  "DETERMINISTIC_FIRST",
  "AI_ONLY_WHEN_USEFUL",
  "NO_DUPLICATE_MODEL_CALL",
  "NO_MODEL_FOR_SIMPLE_NAVIGATION",
]);

export const MAX_CLARIFY_TEXT_LENGTH = 160;
export const MAX_SIMPLIFY_TEXT_LENGTH = 600;
export const MAX_CLASSIFY_TEXT_LENGTH = 80;
export const MAX_EXPLAIN_TEXT_LENGTH = 900;
export const MAX_EXPLAIN_CALCULATION_TEXT_LENGTH = 900;
export const MAX_CANDIDATE_INTENTS = 5;
export const MAX_APPROVED_QUERY_LENGTH = 400;

export function isApprovedAiTask(task) {
  return AI_TASKS.includes(task);
}
