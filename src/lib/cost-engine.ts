import {
  MODEL_CATALOG,
  MODEL_MAP,
  ModelSpec,
  getRequiredCapabilityLevel,
} from './models';
import { WorkloadLineInput } from './schemas';

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  topThreeOptions: Array<{
    model: ModelSpec;
    estimatedMonthlyCost: number;
    qualityLabel: string;
    tradeoff: string;
  }>;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  totalLineSavings: number;
  leverBreakdown: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    meterlineDiscount: number;
  };
  reason: string;
  warnings: string[];
}

export interface AuditCalculationResult {
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  leverTotals: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    meterlineDiscount: number;
  };
  lines: LineOptimizationResult[];
}

/** Realistic production cache hit efficiency (85% of repeated prefix hits warm cache) */
const REALISTIC_CACHE_EFFICIENCY = 0.75;
/** Smart routing sends 60% of simple requests to the provider/tier small model */
const ROUTING_OFFLOAD_SHARE = 0.6;
/** Meterline committed-use flat discount */
const METERLINE_COMMITTED_DISCOUNT = 0.2;

function computeBaseMonthlyCost(
  model: ModelSpec,
  requests: number,
  inputTokens: number,
  outputTokens: number
): number {
  const inputCost = ((requests * inputTokens) / 1_000_000) * model.inputPer1M;
  const outputCost = ((requests * outputTokens) / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

export function calculateWorkloadOptimization(
  lines: WorkloadLineInput[]
): AuditCalculationResult {
  const lineResults: LineOptimizationResult[] = lines.map((line) => {
    const currentModel = MODEL_MAP.get(line.modelId);
    if (!currentModel) {
      throw new Error(`Invalid modelId: ${line.modelId}`);
    }

    const warnings: string[] = [];
    const currentMonthlyCost = computeBaseMonthlyCost(
      currentModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );

    // 1. Find eligible models meeting quality requirement for this taskType
    const maxAllowedTier = getRequiredCapabilityLevel(line.qualityRequirement);
    const requirementLabel = line.qualityRequirement.replaceAll('_', ' ');
    const meetsRequirement = (model: ModelSpec) =>
      model.taskCapability[line.taskType] <= maxAllowedTier;
    const eligibleModels = MODEL_CATALOG.filter(meetsRequirement).sort(
      (a, b) =>
        computeBaseMonthlyCost(
          a,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        ) -
        computeBaseMonthlyCost(
          b,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        )
    );

    const cheapestEligible = eligibleModels[0];
    const currentMeetsRequirement = meetsRequirement(currentModel);
    const costOnCheapest = cheapestEligible
      ? computeBaseMonthlyCost(
          cheapestEligible,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        )
      : currentMonthlyCost;

    // STRICT QUALITY GUARANTEE: never silently keep a model that fails the user's
    // quality bar.
    // - If the current model already meets the requirement and no qualifying model is
    //   cheaper, keep it.
    // - If the current model is under-qualified, recommend the cheapest model that
    //   actually meets the requirement — even when that raises cost — and say so.
    let recommendedModel: ModelSpec;
    let upgradeIncreasesCost = false;
    if (!cheapestEligible) {
      recommendedModel = currentModel;
      warnings.push(
        `No catalog model meets the "${requirementLabel}" requirement for this task type; keeping ${currentModel.name}. Validate this workload manually.`
      );
    } else if (!currentMeetsRequirement) {
      recommendedModel = cheapestEligible;
      upgradeIncreasesCost = costOnCheapest > currentMonthlyCost;
    } else {
      // Only recommend a downgrade if it actually saves money
      recommendedModel =
        costOnCheapest < currentMonthlyCost ? cheapestEligible : currentModel;
    }

    // LEVER 1: Model Downgrade
    const afterDowngradeCost = computeBaseMonthlyCost(
      recommendedModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

    let upgradeIncreasePercent = 0;
    if (upgradeIncreasesCost) {
      upgradeIncreasePercent = Math.round(
        ((afterDowngradeCost - currentMonthlyCost) /
          Math.max(currentMonthlyCost, 0.01)) *
          100
      );
      warnings.push(
        `${currentModel.name} does not meet your "${requirementLabel}" requirement for this task type, so we recommend the cheapest model that does instead of keeping an under-qualified model. Moving to ${recommendedModel.name} raises base token cost by ~${upgradeIncreasePercent}% before caching, routing, and Meterline committed rates.`
      );
    }

    // LEVER 2: Prompt Caching (applied strictly to the RECOMMENDED model's input cost)
    const effectiveCacheRatio =
      (line.repeatedPrefixPct / 100) * REALISTIC_CACHE_EFFICIENCY;
    const recInputBaseCost =
      ((line.requestsPerMonth * line.avgInputTokens) / 1_000_000) *
      recommendedModel.inputPer1M;
    const recCachedInputCost =
      ((line.requestsPerMonth * line.avgInputTokens) / 1_000_000) *
      recommendedModel.cachedInputPer1M;

    const cachingSavings = Math.max(
      0,
      effectiveCacheRatio * (recInputBaseCost - recCachedInputCost)
    );
    const afterCachingCost = afterDowngradeCost - cachingSavings;

    // LEVER 3: Batch Pricing (applied only to remaining post-cache cost on batch-eligible traffic)
    const batchRatio = line.batchablePct / 100;
    const batchSavings =
      recommendedModel.batchDiscount > 0
        ? afterCachingCost * batchRatio * recommendedModel.batchDiscount
        : 0;
    if (batchRatio > 0 && recommendedModel.batchDiscount === 0) {
      warnings.push(
        `${recommendedModel.name} does not offer a native 50% Batch API discount.`
      );
    }
    const afterBatchCost = afterCachingCost - batchSavings;

    // LEVER 4: Smart Complexity Routing (only applicable if staying on a frontier/mid model for interactive traffic)
    let routingSavings = 0;
    const interactiveShare = 1 - batchRatio;
    if (
      recommendedModel.tier !== 'small' &&
      interactiveShare > 0 &&
      line.taskType !== 'agentic_multistep'
    ) {
      const smallPeer = MODEL_CATALOG.filter((m) => m.tier === 'small').sort(
        (a, b) => a.inputPer1M - b.inputPer1M
      )[0];
      if (smallPeer) {
        const smallCost = computeBaseMonthlyCost(
          smallPeer,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        );
        const unitSavingsRatio = Math.max(
          0,
          1 - smallCost / Math.max(afterDowngradeCost, 0.0001)
        );
        routingSavings =
          afterBatchCost *
          interactiveShare *
          ROUTING_OFFLOAD_SHARE *
          unitSavingsRatio;
      }
    }
    if (line.taskType === 'agentic_multistep' && downgradeSavings > 0) {
      warnings.push(
        'Agentic multi-step workflows are sensitive to tool-calling regressions; validate on a 100-trace eval set before full cutover.'
      );
    }
    const afterRoutingCost = afterBatchCost - routingSavings;

    // LEVER 5: Meterline 20% Committed-Use Capacity Discount (applied to final residual spend)
    const meterlineDiscount = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT;
    const optimizedMonthlyCost = Math.max(
      0,
      afterRoutingCost - meterlineDiscount
    );

    // Top 3 model comparison options
    const topThreeOptions = eligibleModels.slice(0, 3).map((m) => ({
      model: m,
      estimatedMonthlyCost: computeBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
      qualityLabel:
        m.taskCapability[line.taskType] === 1
          ? 'Frontier Tier'
          : m.taskCapability[line.taskType] === 2
            ? 'Mid Tier'
            : 'High-Efficiency Small Tier',
      tradeoff: m.tradeoffNote,
    }));

    const reason = (() => {
      if (recommendedModel.id === currentModel.id) {
        return `${currentModel.name} is already the optimal model for ${requirementLabel}; savings come from caching, routing, and Meterline committed rates.`;
      }
      if (upgradeIncreasesCost) {
        return `${currentModel.name} does not meet your ${requirementLabel} requirement for this task type, so we recommend ${recommendedModel.name} — the cheapest model that does. This raises base token cost by ~${upgradeIncreasePercent}%; remaining savings come from caching, routing, and Meterline committed rates.`;
      }
      return `Switching from ${currentModel.name} to ${recommendedModel.name} satisfies your ${requirementLabel} threshold while cutting base token rates by ${Math.round((downgradeSavings / Math.max(currentMonthlyCost, 0.01)) * 100)}%.`;
    })();

    return {
      lineId: line.id,
      label: line.label,
      currentModel,
      recommendedModel,
      topThreeOptions,
      currentMonthlyCost,
      optimizedMonthlyCost,
      totalLineSavings: Math.max(0, currentMonthlyCost - optimizedMonthlyCost),
      leverBreakdown: {
        downgrade: downgradeSavings,
        caching: cachingSavings,
        batch: batchSavings,
        routing: routingSavings,
        meterlineDiscount,
      },
      reason,
      warnings,
    };
  });

  const currentMonthlySpend = lineResults.reduce(
    (sum, l) => sum + l.currentMonthlyCost,
    0
  );
  const optimizedMonthlySpend = lineResults.reduce(
    (sum, l) => sum + l.optimizedMonthlyCost,
    0
  );
  const monthlySavings = Math.max(0, currentMonthlySpend - optimizedMonthlySpend);

  return {
    currentMonthlySpend,
    optimizedMonthlySpend,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPercent:
      currentMonthlySpend > 0
        ? (monthlySavings / currentMonthlySpend) * 100
        : 0,
    leverTotals: {
      downgrade: lineResults.reduce(
        (s, l) => s + l.leverBreakdown.downgrade,
        0
      ),
      caching: lineResults.reduce((s, l) => s + l.leverBreakdown.caching, 0),
      batch: lineResults.reduce((s, l) => s + l.leverBreakdown.batch, 0),
      routing: lineResults.reduce((s, l) => s + l.leverBreakdown.routing, 0),
      meterlineDiscount: lineResults.reduce(
        (s, l) => s + l.leverBreakdown.meterlineDiscount,
        0
      ),
    },
    lines: lineResults,
  };
}