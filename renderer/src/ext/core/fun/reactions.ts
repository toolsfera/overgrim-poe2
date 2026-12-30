import {
  modPoints,
  tagWeight,
  type RareEstimate,
  type RareEstimateInput,
  type RareEstimateWeights,
} from "../pricing/rare-estimate";

/**
 * Reações com humor para a estimativa de raros ("modo zoeira"). Não muda a nota:
 * só reconhece situações engraçadas, como o item quase perfeito com um mod inútil.
 */
export type ReactionKind = "almost-perfect" | "perfect" | "bricked" | "trash";

export interface Reaction {
  kind: ReactionKind;
  /** Mod mais valioso do item (para a legenda). */
  best?: string;
  /** Mod que estragou o item (quase perfeito). */
  dud?: string;
  /** Qual das legendas do tipo usar; fixo por item, para não mudar a cada checagem. */
  variant: number;
}

export const REACTION_RULES = {
  /** Mod "ótimo": pontos a partir disto. */
  greatAt: 3,
  /** Mod "bom": pontos a partir disto. */
  goodAt: 1.5,
  /** Mod "inútil": pontos abaixo disto. */
  dudBelow: 1,
  /** Só itens com pelo menos tantos mods (raro quase cheio). */
  minMods: 5,
  /** Quase perfeito: no máximo tantos mods inúteis. */
  maxDuds: 2,
  /** Legendas por tipo (as chaves de i18n vão de 0 a variants - 1). */
  variants: 3,
} as const;

interface ScoredMod {
  label: string;
  points: number;
  tagWeight: number;
}

export function pickReaction(
  input: RareEstimateInput,
  estimate: RareEstimate,
  weights: RareEstimateWeights,
  rules: typeof REACTION_RULES = REACTION_RULES,
): Reaction | null {
  const mods: ScoredMod[] = input.mods.map((mod) => ({
    label: mod.label,
    // Uma casa decimal, como a nota: evita "empates" quebrados por ruído de ponto flutuante.
    points: Math.round(modPoints(mod, weights, input.slot) * 10) / 10,
    tagWeight: tagWeight(mod, weights, input.slot),
  }));

  if (mods.length < rules.minMods) {
    return null;
  }

  const great = mods.filter((mod) => mod.points >= rules.greatAt);
  const good = mods.filter((mod) => mod.points >= rules.goodAt);
  // O pior primeiro; no empate, o de tag menos útil (o mais "por que isso existe").
  const duds = mods
    .filter((mod) => mod.points < rules.dudBelow)
    .sort(
      (left, right) =>
        left.points - right.points || left.tagWeight - right.tagWeight,
    );
  const best = [...mods].sort((left, right) => right.points - left.points)[0];
  const variant = hashLabels(mods.map((mod) => mod.label)) % rules.variants;
  const open = estimate.openPrefixes + estimate.openSuffixes;

  if (!input.canCraft && open > 0 && great.length >= 1 && good.length >= 2) {
    return { kind: "bricked", best: best.label, variant };
  }

  if (duds.length === 0 && good.length === mods.length && great.length >= 2) {
    return { kind: "perfect", best: best.label, variant };
  }

  if (
    great.length >= 1 &&
    good.length >= 3 &&
    duds.length >= 1 &&
    duds.length <= rules.maxDuds
  ) {
    return {
      kind: "almost-perfect",
      best: best.label,
      dud: duds[0].label,
      variant,
    };
  }

  if (good.length === 0 && estimate.verdict === "vendor") {
    return { kind: "trash", variant };
  }

  return null;
}

/** FNV-1a dos textos dos mods: a mesma peça sempre ganha a mesma legenda. */
function hashLabels(labels: string[]): number {
  let hash = 0x811c9dc5;

  for (const text of labels.join("\n")) {
    hash ^= text.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash;
}
