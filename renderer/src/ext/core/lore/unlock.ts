import type { CampaignArea } from "../reference/areas";
import type { LoreCharacter } from "./lore";

/**
 * Até onde a história pode ser lida sem spoiler: o ato e a posição, na ordem da campanha
 * (a ordem do areas.json), da área mais adiantada em que o personagem já entrou.
 */
export interface LoreProgress {
  act: number;
  index: number;
}

export const NO_PROGRESS: LoreProgress = { act: 0, index: -1 };
export const ALL_PROGRESS: LoreProgress = {
  act: Number.POSITIVE_INFINITY,
  index: Number.POSITIVE_INFINITY,
};

function indexOf(areas: CampaignArea[], id: string): number {
  const lower = id.toLowerCase();
  return areas.findIndex(
    (area) =>
      area.id.toLowerCase() === lower ||
      area.alias.some((alia) => alia.toLowerCase() === lower),
  );
}

/** Progresso de quem já entrou em `areaId` (id ou variante, como o log escreve). */
export function progressAt(
  areas: CampaignArea[],
  areaId: string | undefined,
): LoreProgress {
  if (!areaId) {
    return NO_PROGRESS;
  }

  const index = indexOf(areas, areaId);
  return index < 0 ? NO_PROGRESS : { act: areas[index].act, index };
}

/** Progresso escolhido à mão: o ato inteiro aberto. */
export function progressThroughAct(
  areas: CampaignArea[],
  act: number,
): LoreProgress {
  let index = -1;
  areas.forEach((left, i) => {
    if (left.act <= act) {
      index = i;
    }
  });
  return { act, index };
}

/** Das duas áreas, a mais adiantada na campanha (para guardar só o ponto mais longe). */
export function furtherArea(
  areas: CampaignArea[],
  current: string | undefined,
  next: string,
): string {
  if (!current) {
    return next;
  }

  return indexOf(areas, next) > indexOf(areas, current) ? next : current;
}

/** Dos dois progressos, o mais adiantado. */
export function furtherProgress(left: LoreProgress, right: LoreProgress) {
  return right.index > left.index ? right : left;
}

/** Progresso aproximado pelo nível do personagem quando o log ainda não leu nenhuma área. */
export function progressForLevel(
  areas: CampaignArea[],
  level: number,
): LoreProgress {
  if (level <= 0 || !areas.length) {
    return NO_PROGRESS;
  }

  let index = -1;

  for (let i = 0; i < areas.length; i++) {
    if (areas[i].level > 0 && areas[i].level <= level) {
      index = i;
    }
  }

  return index < 0 ? NO_PROGRESS : { act: areas[index].act, index };
}

/** O ato 1 e a introdução estão sempre abertos: são o começo do jogo. */
export function isActOpen(act: number, progress: LoreProgress): boolean {
  return act <= Math.max(1, progress.act);
}

export function isCharacterOpen(
  areas: CampaignArea[],
  character: Pick<LoreCharacter, "area" | "act">,
  progress: LoreProgress,
): boolean {
  const index = character.area ? indexOf(areas, character.area) : -1;

  if (index < 0) {
    return isActOpen(character.act, progress);
  }

  return progress.index >= index;
}

/** Personagens cuja história se abre nesta área (id ou variante). */
export function charactersAt(
  areas: CampaignArea[],
  characters: LoreCharacter[],
  areaId: string,
): LoreCharacter[] {
  const index = indexOf(areas, areaId);

  if (index < 0) {
    return [];
  }

  return characters.filter(
    (character) =>
      character.area !== undefined && indexOf(areas, character.area) === index,
  );
}
