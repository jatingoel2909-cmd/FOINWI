/**
 * Planning entry for a future guarded model step.
 * Phase 4A never changes the production IntelligenceResponse.
 */

import { runIntelligence } from "../engine/runIntelligence.js";
import { buildApprovedAiContext, getApprovedIntent } from "./aiApprovedContext.js";
import { complete } from "./aiProviderAdapter.js";
import { resolveAiFailure } from "./aiFailureFallback.js";
import { routeAiTask } from "./aiTaskRouter.js";
import { executeTrustedCalculator } from "./trustedCalculatorExecutor.js";
import { validateModelDraft } from "./aiOutputValidator.js";
import {
  buildApprovedCalculatorExplanationContext,
  CALCULATOR_EXPLANATION_REASON,
  CALCULATOR_EXPLANATION_TASK,
  wantsTrustedCalculatorExplanation,
} from "./calculatorExplanationContext.js";

export function planGuardedIntelligence(request = {}, options = {}) {
  const response = runIntelligence(request);
  const query = typeof request.query === "string" ? request.query : "";
  const plan = routeAiTask(query);
  const plannedIntentIds = Array.isArray(plan.candidateIntentIds)
    ? plan.candidateIntentIds.filter((id) => typeof id === "string")
    : [];
  const responseIntentIds = response.intent && response.intent !== "safety-boundary"
    ? [response.intent]
    : [];
  const candidateIntentIds = plannedIntentIds.length ? plannedIntentIds : responseIntentIds;
  const trustedResult = executeTrustedCalculator(plan.calculatorHandoff ?? null, {
    buildEmiSummary: options.buildEmiSummary,
    buildSipSummary: options.buildSipSummary,
  });

  let aiPlan = plan;
  let approvedContext = plan.useAi
    ? buildApprovedAiContext({
      task: plan.task,
      userQuery: query,
      candidateIntentIds,
      surface: request.surface,
    })
    : null;

  if (trustedResult && wantsTrustedCalculatorExplanation(query)) {
    const explanationContext = buildApprovedCalculatorExplanationContext({
      trustedResult,
      userQuery: query,
      surface: request.surface,
    });
    if (explanationContext) {
      aiPlan = {
        ...plan,
        useAi: true,
        task: CALCULATOR_EXPLANATION_TASK,
        reason: CALCULATOR_EXPLANATION_REASON,
      };
      approvedContext = explanationContext;
    }
  }

  const planned = {
    response,
    aiPlan,
    approvedContext,
  };
  if (trustedResult) planned.trustedResult = trustedResult;
  return planned;
}

export async function previewGuardedAiInvocation(request = {}) {
  const planned = planGuardedIntelligence(request);
  if (!planned.aiPlan.useAi) {
    return {
      ...planned,
      draftValidation: null,
      provider: { ok: false, draft: null, error: null },
    };
  }

  const provider = await complete({
    task: planned.aiPlan.task,
    userQuery: request.query,
    approvedContext: planned.approvedContext,
    constraints: planned.approvedContext?.constraints,
  });

  if (!provider.ok) {
    return {
      ...planned,
      provider,
      fallback: resolveAiFailure(request, planned.response, provider.error),
      draftValidation: provider.draft ? validateModelDraft(provider.draft, {
        sourceContent: planned.approvedContext?.approvedCopy?.[0]?.simpleAnswer
          ?? getApprovedIntent(planned.response.intent)?.simpleAnswer
          ?? "",
        approvedContext: planned.approvedContext,
      }) : null,
    };
  }

  return {
    ...planned,
    provider,
    fallback: resolveAiFailure(request, planned.response, { code: "schema-failure" }),
  };
}
