import { isRunicVariant, type BaseItem } from "../reference/bases";
import { baseScore, canWear, type BaseRow } from "./guide-hints";
import type { CharacterSnapshot } from "./types";

export interface UsableBase {
  base: BaseItem;
  /** Quanto a mais de dano ou defesa que a da peça vestida. */
  gain?: number;
}

/** A habilidade que a base concede (cetro, cajado): trocar de base troca a habilidade junto. */
const skillOf = (base: BaseItem) =>
  base.implicits
    .find((line) => /^Grants Skill:/i.test(line))
    ?.replace(/\(?\d+(?:-\d+)?\)?/g, "");

/**
 * As melhores bases que o personagem já pode vestir no lugar, no tipo de defesa que o guia usa e com
 * a mesma habilidade, quando a base concede uma.
 * Vestindo a melhor, a lista vem vazia. Anel, amuleto e cinto não têm número: valem as de maior
 * nível.
 */
export function usableBases(
  row: Pick<BaseRow, "item" | "current" | "guideBase">,
  bases: readonly BaseItem[],
  character: Pick<CharacterSnapshot, "level" | "stats">,
  limit = 3,
): UsableBase[] {
  // Única: `current` vem vazio, mas a base dela ainda diz a classe do lugar.
  const worn =
    row.current ?? bases.find((base) => base.name === row.item?.baseType);
  const profile = row.guideBase ?? worn;

  if (!profile) {
    return [];
  }

  const skill = skillOf(profile);
  const comparable =
    row.current?.type === profile.type &&
    row.current.subType === profile.subType;
  const now = comparable ? baseScore(row.current!) : undefined;
  return bases
    .filter(
      (base) =>
        base.type === profile.type &&
        base.subType === profile.subType &&
        base.name !== worn?.name &&
        skillOf(base) === skill &&
        !isRunicVariant(base.name) &&
        canWear(base, character),
    )
    .map((base) => ({ base, score: baseScore(base) }))
    .filter(({ score }) => now === undefined || (score ?? 0) > now)
    .sort(
      (left, right) =>
        (right.score ?? 0) - (left.score ?? 0) ||
        right.base.level - left.base.level,
    )
    .slice(0, limit)
    .map(({ base, score }) => ({
      base,
      gain:
        now !== undefined && score !== undefined
          ? Math.round((score - now) * 10) / 10
          : undefined,
    }));
}
