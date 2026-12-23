import { isLevelInRange, MAX_CHARACTER_LEVEL } from "../shared/level-range";
import type {
  BuildPlan,
  PlannedGem,
  PlannedPassive,
  PlannedSlot,
} from "./types";

/** O que o guia recomenda para um nível específico do personagem. */
export interface PlanStage {
  level: number;
  passives: PlannedPassive[];
  gems: PlannedGem[];
  slots: PlannedSlot[];
}

export function planStageForLevel(plan: BuildPlan, level: number): PlanStage {
  return {
    level,
    passives: plan.passives.filter((p) => isLevelInRange(level, p.levels)),
    gems: plan.gems
      .filter((g) => isLevelInRange(level, g.levels))
      .map((g) => ({
        ...g,
        supports: g.supports.filter((s) => isLevelInRange(level, s.levels)),
      })),
    slots: plan.slots.filter((s) => isLevelInRange(level, s.levels)),
  };
}

export interface PlannedRespec {
  /** Primeiro nível em que o nó deixa de fazer parte do guia. */
  atLevel: number;
  passive: PlannedPassive;
}

/**
 * Nós que o guia manda alocar agora e remover mais tarde (respec),
 * do nível atual em diante, ordenados pelo nível do respec.
 */
export function upcomingRespecs(
  plan: BuildPlan,
  level: number,
): PlannedRespec[] {
  return plan.passives
    .filter(
      (p) =>
        p.levels.max < MAX_CHARACTER_LEVEL && isLevelInRange(level, p.levels),
    )
    .map((passive) => ({ atLevel: passive.levels.max + 1, passive }))
    .sort((a, b) => a.atLevel - b.atLevel);
}
