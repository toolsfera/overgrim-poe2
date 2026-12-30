import { gemDisplayName } from "../../core/build-checker/gem-names";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { BuildPlan } from "../../core/build-plan/types";

export interface GemUse {
  from: "build" | "guide";
  /** Nível da gema na build, ou nível do personagem em que o guia começa a usar. */
  level: number;
  /** Reforço: a habilidade em que ele está. */
  skill?: string;
}

/** Cada gema que a build ou o guia usam, pelo nome em inglês, e onde. */
export function gemUse(
  character: Pick<CharacterSnapshot, "skills"> | undefined,
  plan: Pick<BuildPlan, "gems"> | null,
): Map<string, GemUse[]> {
  const found = new Map<string, GemUse[]>();
  const add = (name: string, use: GemUse) => {
    const list = found.get(name) ?? [];

    // O guia repete a gema a cada etapa: vale a primeira.
    if (
      !list.some(
        (gemUse) => gemUse.from === use.from && gemUse.skill === use.skill,
      )
    ) {
      found.set(name, [...list, use]);
    }
  };

  for (const { gems, enabled } of character?.skills ?? []) {
    if (!enabled) {
      continue;
    }

    const skill = gems.find((gem) => !gem.isSupport)?.name;

    for (const gem of gems) {
      add(gem.name, {
        from: "build",
        level: gem.level,
        skill: gem.isSupport ? skill : undefined,
      });
    }
  }

  for (const gem of plan?.gems ?? []) {
    const skill = gemDisplayName(gem.gemId);
    add(skill, { from: "guide", level: gem.levels.min });

    for (const support of gem.supports) {
      add(gemDisplayName(support.gemId), {
        from: "guide",
        level: support.levels.min,
        skill,
      });
    }
  }

  return found;
}
