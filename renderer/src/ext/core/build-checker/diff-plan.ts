import { gemDisplayName } from "./gem-names";
import { planStageForLevel } from "../build-plan/plan-stage";
import { PLAN_SLOTS } from "../build-plan/slot-priorities";
import type { BuildPlan } from "../build-plan/types";
import { sortByPriority, type Finding } from "./fundamentals";
import type { CharacterSnapshot, SnapshotSkill } from "./types";

/**
 * O que a etapa atual do guia pede e o personagem não tem: skills, supports de cada
 * skill e itens únicos. Gemas são comparadas pelo id de metadados, que é o mesmo no
 * PoB e no `.build.json`. Passivas ficam para quando houver dados da árvore
 * (o guia usa ids de texto e o PoB, números).
 */
export function diffAgainstPlan(
  character: CharacterSnapshot,
  plan: BuildPlan,
): Finding[] {
  const stage = planStageForLevel(plan, character.level);
  const groups = character.skills.filter((skill) => skill.enabled);
  const out: Finding[] = [];

  for (const planned of stage.gems) {
    const group = groups.find((group) => hasGem(group, planned.gemId));

    if (!group) {
      out.push({
        kind: "plan-skill-missing",
        area: "plan",
        priority: 2,
        params: { gem: gemDisplayName(planned.gemId) },
      });
      continue;
    }

    for (const support of planned.supports) {
      if (hasGem(group, support.gemId)) {
        continue;
      }

      out.push({
        kind: "plan-support-missing",
        area: "plan",
        priority: 1,
        params: {
          gem: gemDisplayName(planned.gemId),
          support: gemDisplayName(support.gemId),
        },
      });
    }
  }

  const items = new Map(character.items.map((i) => [i.slot, i]));

  for (const planned of stage.slots) {
    const slot = PLAN_SLOTS[planned.inventoryId];

    if (!slot || !planned.uniqueName) {
      continue;
    }

    if (items.get(slot)?.name === planned.uniqueName) {
      continue;
    }

    out.push({
      kind: "plan-unique-missing",
      area: "plan",
      priority: 2,
      params: { slot, unique: planned.uniqueName },
      slot,
    });
  }

  return sortByPriority(out);
}

function hasGem(group: SnapshotSkill, gemId: string): boolean {
  return group.gems.some((gem) => gem.enabled && gem.gemId === gemId);
}
