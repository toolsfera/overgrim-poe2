import type { CharacterSnapshot, SnapshotSkill } from "../build-checker/types";
import { gemDisplayName } from "../build-checker/gem-names";
import { isLevelInRange, MAX_CHARACTER_LEVEL } from "../shared/level-range";
import { planStageForLevel } from "./plan-stage";
import type { BuildPlan } from "./types";

export interface StageRange {
  min: number;
  max: number;
}

/** O trecho de níveis em que o guia pede as mesmas gemas. */
export function stageRange(plan: BuildPlan, level: number): StageRange {
  const starts = new Set([1]);

  for (const gem of plan.gems) {
    for (const { levels } of [gem, ...gem.supports]) {
      starts.add(levels.min);

      if (levels.max < MAX_CHARACTER_LEVEL) {
        starts.add(levels.max + 1);
      }
    }
  }

  const sorted = [...starts].sort((left, right) => left - right);
  const next = sorted.find((start) => start > level);
  return {
    min: sorted.filter((start) => start <= level).pop() ?? 1,
    max: next ? next - 1 : MAX_CHARACTER_LEVEL,
  };
}

export interface StepChange {
  /** Guarda o "não vou usar". */
  id: string;
  kind: "add" | "remove" | "support";
  /** Nome em inglês da gema que entra, sai ou é ligada. */
  gem: string;
  /** A habilidade em que o suporte entra. */
  skill?: string;
}

export interface StageStep extends StageRange {
  changes: StepChange[];
  /** O personagem importado é de antes desta etapa: a lista pode já ter sido feita. */
  stale: boolean;
}

function has(group: SnapshotSkill, gemId: string): boolean {
  return group.gems.some((gem) => gem.enabled && gem.gemId === gemId);
}

/**
 * O que o guia pede no nível de agora e a build importada não tem, e o que ele deixou para
 * trás. Habilidade que o guia nunca citou é escolha do jogador e não entra.
 */
export function stageStep(
  character: Pick<CharacterSnapshot, "level" | "skills">,
  plan: BuildPlan,
  level: number,
  skipped: readonly string[] = [],
): StageStep {
  const range = stageRange(plan, level);
  const { gems } = planStageForLevel(plan, level);
  const groups = character.skills.filter((group) => group.enabled);
  const changes: StepChange[] = [];

  for (const planned of gems) {
    const skill = gemDisplayName(planned.gemId);
    const group = groups.find((group) => has(group, planned.gemId));

    if (!group) {
      changes.push({ id: planned.gemId, kind: "add", gem: skill });
      continue;
    }

    for (const support of planned.supports) {
      if (!has(group, support.gemId)) {
        changes.push({
          id: `${planned.gemId}+${support.gemId}`,
          kind: "support",
          gem: gemDisplayName(support.gemId),
          skill,
        });
      }
    }
  }

  const left = new Set(
    plan.gems
      .filter((gem) => gem.levels.max < level)
      .map((gem) => gem.gemId)
      .filter((id) => !gems.some((gem) => gem.gemId === id)),
  );

  for (const gemId of left) {
    if (groups.some((group) => has(group, gemId))) {
      changes.push({
        id: `-${gemId}`,
        kind: "remove",
        gem: gemDisplayName(gemId),
      });
    }
  }

  const order = { add: 0, remove: 1, support: 2 };
  return {
    ...range,
    changes: changes
      .filter((change) => !skipped.includes(change.id))
      .sort((left, right) => order[left.kind] - order[right.kind]),
    stale: !isLevelInRange(character.level, range),
  };
}
