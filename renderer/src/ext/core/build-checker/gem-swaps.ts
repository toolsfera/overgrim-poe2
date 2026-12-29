import type { CharacterSnapshot, SnapshotSkill } from "./types";

/**
 * Uma troca de reforço que a pessoa disse ter feito no jogo. Vale até o PoB trazer dados novos: aí
 * quem manda é ele, tenha a troca aparecido lá ou não.
 */
export interface DoneSwap {
  /** Id da habilidade no jogo (`SkillGemRagingSpirits`). */
  skill: string;
  put?: { id: string; name: string };
  take?: string;
  at: number;
  /** Os reforços que o PoB tinha na habilidade quando a troca foi marcada. */
  pob: string;
}

const groupOf = (skills: readonly SnapshotSkill[], id: string) =>
  skills.find(
    (group) =>
      group.enabled &&
      group.gems.some((g) => !g.isSupport && g.enabled && g.gemId === id),
  );

/** Os reforços de uma habilidade, como o PoB os tem. */
export function supportsSignature(
  skills: readonly SnapshotSkill[],
  id: string,
): string {
  return (groupOf(skills, id)?.gems ?? [])
    .filter((g) => g.isSupport && g.enabled)
    .map((g) => g.gemId)
    .sort()
    .join();
}

/** As trocas que ainda valem. `savedAt`: quando o PoB gravou ou importou a build. */
export function activeSwaps(
  swaps: readonly DoneSwap[],
  skills: readonly SnapshotSkill[],
  savedAt = 0,
): DoneSwap[] {
  return swaps.filter(
    (swap) =>
      swap.at > savedAt && swap.pob === supportsSignature(skills, swap.skill),
  );
}

/** O personagem com as trocas feitas. */
export function applySwaps(
  character: CharacterSnapshot,
  swaps: readonly DoneSwap[],
): CharacterSnapshot {
  let { skills } = character;

  for (const { skill, put, take } of swaps) {
    const group = groupOf(skills, skill);

    if (!group) {
      continue;
    }

    const gems = [...group.gems];
    const at = gems.findIndex((g) => g.isSupport && g.name === take);

    if (at >= 0) {
      gems.splice(at, 1);
    }

    if (put) {
      gems.splice(at >= 0 ? at : gems.length, 0, {
        gemId: put.id,
        name: put.name,
        level: 1,
        quality: 0,
        isSupport: true,
        enabled: true,
      });
    }

    skills = skills.map((s) => (s === group ? { ...group, gems } : s));
  }

  return { ...character, skills };
}
