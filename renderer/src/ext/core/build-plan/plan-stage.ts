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
    passives: plan.passives.filter((passive) =>
      isLevelInRange(level, passive.levels),
    ),
    gems: plan.gems
      .filter((gem) => isLevelInRange(level, gem.levels))
      .map((gem) => ({
        ...gem,
        supports: gem.supports.filter((support) =>
          isLevelInRange(level, support.levels),
        ),
      })),
    slots: plan.slots.filter((slot) => isLevelInRange(level, slot.levels)),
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
      (passive) =>
        passive.levels.max < MAX_CHARACTER_LEVEL &&
        isLevelInRange(level, passive.levels),
    )
    .map((passive) => ({ atLevel: passive.levels.max + 1, passive }))
    .sort((left, right) => left.atLevel - right.atLevel);
}
