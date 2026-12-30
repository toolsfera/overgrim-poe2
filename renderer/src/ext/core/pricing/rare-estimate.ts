import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumberRecord,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/**
 * Indicativo local de valor de um item raro (SPEC D14). Sem dados de mercado:
 * só diz se vale consultar o preço e quais mods fazem o item interessante.
 */
export interface RareEstimateWeights {
  patch: string;
  /** Pontos por tier (1 = melhor tier do jogo). Tiers ausentes valem 0. */
  tierPoints: Record<string, number>;
  defaultTagWeight: number;
  /** Chaves em minúsculas, como as tags da descrição avançada do jogo. */
  tagWeights: Record<string, number>;
  /**
   * Pesos por tipo de peça, por cima de `tagWeights` (ex.: "speed" em botas é
   * velocidade de movimento; em luvas, de ataque).
   */
  slotTagWeights: Record<string, Record<string, number>>;
  openAffixPoints: number;
  /** Abaixo deste nível do item, os tiers mais altos não rolam: afixo livre vale menos. */
  openAffixMinItemLevel: number;
  lowItemLevelAffixFactor: number;
  maxAffixesPerType: number;
  /** Combinações que valem mais juntas do que separadas (ex.: vida + 2 resistências). */
  combos: RareCombo[];
  /** Só mods até este tier contam para as combinações. */
  comboMaxTier: number;
  verdict: { checkAt: number; promisingAt: number };
}

export interface RareCombo {
  id: string;
  /** Tipos de peça em que vale; vazio = qualquer peça. */
  slots: string[];
  /** Quantos mods com cada tag são exigidos. */
  tags: Record<string, number>;
  bonus: number;
}

export interface RareModInput {
  generation?: "prefix" | "suffix";
  tier?: number;
  tags: string[];
  /** Texto do mod para mostrar como motivo. */
  label: string;
}

export interface RareEstimateInput {
  mods: RareModInput[];
  /** Corrompido ou não modificável: afixos livres não contam. */
  canCraft: boolean;
  /** Tipo de peça (helmet, boots, ring...), para os pesos por peça e as combinações. */
  slot?: string;
  itemLevel?: number;
}

export type RareVerdict = "vendor" | "check" | "promising";

export interface RareEstimateReason {
  label: string;
  points: number;
  tier?: number;
  tierPoints: number;
  tag?: string;
  tagWeight: number;
}

export interface RareEstimate {
  score: number;
  verdict: RareVerdict;
  /** Mods que somaram pontos, do mais valioso ao menos. */
  reasons: RareEstimateReason[];
  /** Combinações encontradas (ids de `combos`). */
  combos: string[];
  comboDetails: Array<{ id: string; bonus: number }>;
  modScore: number;
  craftScore: number;
  comboScore: number;
  zeroPointMods: number;
  openPrefixes: number;
  openSuffixes: number;
  /** Nível do item baixo demais para os melhores tiers nos afixos livres. */
  lowItemLevel: boolean;
}

export function estimateRare(
  input: RareEstimateInput,
  weights: RareEstimateWeights,
): RareEstimate {
  const scoredMods = input.mods.map((mod) => {
    const tierPoints =
      mod.tier !== undefined ? (weights.tierPoints[String(mod.tier)] ?? 0) : 0;
    const tag = bestTag(mod, weights, input.slot);
    const points = tierPoints === 0 ? 0 : tierPoints * tag.weight;
    return {
      label: mod.label,
      points,
      tier: mod.tier,
      tierPoints,
      tag: tag.tag,
      tagWeight: tag.weight,
    };
  });
  const reasons = scoredMods
    .filter((mod) => mod.points > 0)
    .sort((left, right) => right.points - left.points);
  const zeroPointMods = scoredMods.length - reasons.length;

  const count = (group: RareModInput["generation"]) =>
    input.mods.filter((mod) => mod.generation === group).length;
  const openPrefixes = Math.max(0, weights.maxAffixesPerType - count("prefix"));
  const openSuffixes = Math.max(0, weights.maxAffixesPerType - count("suffix"));

  const lowItemLevel =
    input.itemLevel !== undefined &&
    input.itemLevel < weights.openAffixMinItemLevel;
  const affixValue =
    weights.openAffixPoints *
    (lowItemLevel ? weights.lowItemLevelAffixFactor : 1);
  const craftScore = input.canCraft
    ? (openPrefixes + openSuffixes) * affixValue
    : 0;

  const combos = matchCombos(input, weights);
  const comboScore = combos.reduce((sum, combo) => sum + combo.bonus, 0);

  const modScore = reasons.reduce((sum, reason) => sum + reason.points, 0);
  const score = round(modScore + craftScore + comboScore);

  return {
    score,
    verdict:
      score >= weights.verdict.promisingAt
        ? "promising"
        : score >= weights.verdict.checkAt
          ? "check"
          : "vendor",
    reasons: reasons.map((reason) => ({
      ...reason,
      points: round(reason.points),
    })),
    combos: combos.map((combo) => combo.id),
    comboDetails: combos.map((combo) => ({ id: combo.id, bonus: combo.bonus })),
    modScore: round(modScore),
    craftScore: round(craftScore),
    comboScore: round(comboScore),
    zeroPointMods,
    openPrefixes,
    openSuffixes,
    lowItemLevel,
  };
}

/** Tag vencedora (se alguma casou com os pesos) e seu peso para a peça. */
export function bestTag(
  mod: RareModInput,
  weights: RareEstimateWeights,
  slot?: string,
): { tag?: string; weight: number } {
  const bySlot = (slot && weights.slotTagWeights[slot]) || {};
  let winner: string | undefined;
  let weight = weights.defaultTagWeight;

  for (const tag of mod.tags) {
    const key = tag.toLowerCase();
    const candidate = bySlot[key] ?? weights.tagWeights[key];

    if (candidate !== undefined && candidate > weight) {
      weight = candidate;
      winner = key;
    }
  }

  return { tag: winner, weight };
}

/** Peso da tag mais valiosa do mod, com os pesos da peça por cima dos gerais. */
export function tagWeight(
  mod: RareModInput,
  weights: RareEstimateWeights,
  slot?: string,
): number {
  return bestTag(mod, weights, slot).weight;
}

/** Pontos de um mod sozinho a partir dos quais ele já chama comprador. */
export const SOUGHT_AFTER_POINTS = 2;

/** Pontos do tier × peso da tag mais valiosa do mod. */
export function modPoints(
  mod: RareModInput,
  weights: RareEstimateWeights,
  slot?: string,
): number {
  if (mod.tier === undefined) {
    return 0;
  }

  const tierPoints = weights.tierPoints[String(mod.tier)] ?? 0;

  if (tierPoints === 0) {
    return 0;
  }

  return tierPoints * tagWeight(mod, weights, slot);
}

/** Combinações satisfeitas por mods bons (tier até `comboMaxTier`), cada mod contando uma vez por tag. */
function matchCombos(
  input: RareEstimateInput,
  weights: RareEstimateWeights,
): RareCombo[] {
  const good = input.mods.filter(
    (mod) => mod.tier !== undefined && mod.tier <= weights.comboMaxTier,
  );
  const withTag = (tag: string) =>
    good.filter((input) => input.tags.some((t) => t.toLowerCase() === tag))
      .length;
  return weights.combos.filter(
    (combo) =>
      (combo.slots.length === 0 ||
        (input.slot !== undefined && combo.slots.includes(input.slot))) &&
      Object.entries(combo.tags).every(([tag, value]) => withTag(tag) >= value),
  );
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function parseRareEstimateWeights(
  json: string,
): Result<RareEstimateWeights, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const verdict = asObject(root.verdict, "$.verdict");
    const weights: RareEstimateWeights = {
      patch: requiredString(root, "patch", "$"),
      tierPoints: optionalNumberRecord(root, "tierPoints", "$"),
      defaultTagWeight: requiredNumber(root, "defaultTagWeight", "$"),
      tagWeights: optionalNumberRecord(root, "tagWeights", "$"),
      slotTagWeights: readSlotWeights(root.slotTagWeights),
      openAffixPoints: requiredNumber(root, "openAffixPoints", "$"),
      openAffixMinItemLevel: requiredNumber(root, "openAffixMinItemLevel", "$"),
      lowItemLevelAffixFactor: requiredNumber(
        root,
        "lowItemLevelAffixFactor",
        "$",
      ),
      maxAffixesPerType: requiredNumber(root, "maxAffixesPerType", "$"),
      combos: optionalArray(root, "combos", "$").map(readCombo),
      comboMaxTier: requiredNumber(root, "comboMaxTier", "$"),
      verdict: {
        checkAt: requiredNumber(verdict, "checkAt", "$.verdict"),
        promisingAt: requiredNumber(verdict, "promisingAt", "$.verdict"),
      },
    };

    if (weights.verdict.checkAt > weights.verdict.promisingAt) {
      throw new FieldError("$.verdict.checkAt", "≤ promisingAt");
    }

    if (
      Object.keys(weights.tagWeights).some((key) => key !== key.toLowerCase())
    ) {
      throw new FieldError("$.tagWeights", "lowercase keys");
    }

    return weights;
  });
}

function readSlotWeights(raw: unknown): Record<string, Record<string, number>> {
  if (raw === undefined) {
    return {};
  }

  const obj = asObject(raw, "$.slotTagWeights");
  return Object.fromEntries(
    Object.keys(obj).map((slot) => {
      const tags = optionalNumberRecord(obj, slot, "$.slotTagWeights");

      if (Object.keys(tags).some((key) => key !== key.toLowerCase())) {
        throw new FieldError(`$.slotTagWeights.${slot}`, "lowercase keys");
      }

      return [slot, tags];
    }),
  );
}

function readCombo(raw: unknown, index: number): RareCombo {
  const path = `$.combos[${index}]`;
  const obj = asObject(raw, path);
  return {
    id: requiredString(obj, "id", path),
    slots: optionalArray(obj, "slots", path).map((value, i) => {
      if (typeof value !== "string") {
        throw new FieldError(`${path}.slots[${i}]`, "string");
      }

      return value;
    }),
    tags: optionalNumberRecord(obj, "tags", path),
    bonus: requiredNumber(obj, "bonus", path),
  };
}
