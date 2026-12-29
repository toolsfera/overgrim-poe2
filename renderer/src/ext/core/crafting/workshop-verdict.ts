import type { Diagnosis, DiagnosisItem } from "./item-diagnosis";

/**
 * A resposta curta da Oficina: vale mexer nesta peça ou é melhor trocar?
 * `start`: base ainda sem mods, dá para começar. `replace`: quase nada serve e não há espaço que
 * resolva. `improve`: tem o que aproveitar. `done`: cheia de mods úteis. `locked`: não muda mais.
 */
export type WorkshopVerdict =
  "locked" | "start" | "improve" | "replace" | "done" | "unknown";

/** Mods úteis que uma peça rara precisa ter para o craft compensar. */
const WORTH_KEEPING = 2;

export function workshopVerdict(
  item: Pick<DiagnosisItem, "rarity" | "corrupted" | "mirrored" | "sanctified">,
  {
    mods,
    prefixes,
    suffixes,
  }: Pick<Diagnosis, "mods" | "prefixes" | "suffixes">,
  /** Sem build não dá para dizer o que serve. */
  hasBuild: boolean,
): WorkshopVerdict {
  if (
    item.corrupted ||
    item.mirrored ||
    item.sanctified ||
    item.rarity === "unique"
  ) {
    return "locked";
  }

  if (item.rarity === "normal" || item.rarity === "magic") {
    return "start";
  }

  if (!hasBuild) {
    return "unknown";
  }

  const useful = mods.filter((mod) => mod.reasons.length > 0).length;
  const free = prefixes.max - prefixes.used + (suffixes.max - suffixes.used);

  if (free <= 0 && useful >= mods.length - 1 && useful > 0) {
    return "done";
  }

  return useful >= WORTH_KEEPING ? "improve" : "replace";
}
