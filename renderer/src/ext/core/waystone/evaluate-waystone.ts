import type {
  DangerHit,
  ScoreContribution,
  Severity,
  UserModOverride,
  Verdict,
  WaystoneEvaluation,
  WaystoneInput,
  WaystonePreset,
  WaystoneProperty,
  WaystoneWeights,
} from "./types";

export interface EvaluationContext {
  /** Presets ativos: o `base` mais o de dano e o de defesa escolhidos. */
  presets: WaystonePreset[];
  overrides: UserModOverride[];
  weights: WaystoneWeights;
}

export function evaluateWaystone(
  input: WaystoneInput,
  context: EvaluationContext,
): WaystoneEvaluation {
  const rules = buildDangerRules(context.presets, context.overrides);

  const hits = input.mods.flatMap((mod): DangerHit[] => {
    const rule = rules.get(mod.statRef);
    return rule ? [{ ...rule, statRef: mod.statRef, roll: mod.roll }] : [];
  });

  const dangerFromProperties = propertyContributions(
    input,
    context.weights.danger.properties,
  );
  const dangerScore =
    sum(
      hits
        .filter((hit) => hit.decision === "warning")
        .map((hit) => hit.severity),
    ) + sum(dangerFromProperties.map((property) => property.points));

  const valueContributions = [
    ...tierContribution(input, context.weights.value.pointsPerTier),
    ...propertyContributions(input, context.weights.value.properties),
    ...modContributions(input, context.weights.value.mods),
  ];

  return {
    danger: {
      score: round(dangerScore),
      hits,
      contributions: dangerFromProperties,
    },
    value: {
      score: round(
        sum(valueContributions.map((contribution) => contribution.points)),
      ),
      contributions: valueContributions,
    },
    verdict: decideVerdict(hits, dangerScore, context.weights),
  };
}

export type DangerRule = Omit<DangerHit, "statRef" | "roll">;

/**
 * Junta presets e ajustes do usuário numa regra por stat:
 * entre presets, `deadly` vence `warning` e fica a maior severidade;
 * um ajuste do usuário substitui tudo, e `ignore` remove o stat.
 */
export function buildDangerRules(
  presets: WaystonePreset[],
  overrides: UserModOverride[],
): Map<string, DangerRule> {
  const rules = new Map<string, DangerRule>();

  for (const preset of presets) {
    for (const mod of preset.mods) {
      const current = rules.get(mod.statRef);

      if (!current) {
        rules.set(mod.statRef, {
          decision: mod.decision,
          severity: mod.severity,
          presetIds: [preset.id],
          fromUser: false,
        });
        continue;
      }

      current.decision =
        current.decision === "deadly" || mod.decision === "deadly"
          ? "deadly"
          : "warning";
      current.severity = Math.max(current.severity, mod.severity) as Severity;
      current.presetIds.push(preset.id);
    }
  }

  for (const override of overrides) {
    if (override.decision === "ignore") {
      rules.delete(override.statRef);
      continue;
    }

    rules.set(override.statRef, {
      decision: override.decision,
      severity: override.severity ?? rules.get(override.statRef)?.severity ?? 1,
      presetIds: [],
      fromUser: true,
    });
  }

  return rules;
}

function decideVerdict(
  hits: DangerHit[],
  dangerScore: number,
  weights: WaystoneWeights,
): Verdict {
  if (hits.some((hit) => hit.decision === "deadly")) {
    return "skip";
  }

  if (dangerScore >= weights.verdict.skipAtDanger) {
    return "skip";
  }

  if (dangerScore >= weights.verdict.cautionAtDanger) {
    return "caution";
  }

  return "run";
}

function tierContribution(
  input: WaystoneInput,
  pointsPerTier: number,
): ScoreContribution[] {
  if (input.tier === undefined || pointsPerTier === 0) {
    return [];
  }

  return [{ source: { kind: "tier" }, points: input.tier * pointsPerTier }];
}

function propertyContributions(
  input: WaystoneInput,
  pointsPerUnit: Partial<Record<WaystoneProperty, number>>,
): ScoreContribution[] {
  return (Object.keys(pointsPerUnit) as WaystoneProperty[])
    .filter((property) => input.properties[property] !== undefined)
    .map((property) => ({
      source: { kind: "property", property },
      points: input.properties[property]! * pointsPerUnit[property]!,
    }));
}

function modContributions(
  input: WaystoneInput,
  pointsPerUnit: Record<string, number>,
): ScoreContribution[] {
  return input.mods
    .filter((mod) => mod.roll !== undefined && mod.statRef in pointsPerUnit)
    .map((mod) => ({
      source: { kind: "mod", statRef: mod.statRef },
      points: mod.roll! * pointsPerUnit[mod.statRef],
    }));
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
