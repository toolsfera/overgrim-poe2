/**
 * O que fazer com um item depois de checar: vender no trade, recuperar na bancada
 * (encaixes e qualidade viram moeda) ou desencantar no NPC (vira fragmentos).
 */

export type DestinationKind =
  "trade" | "check-price" | "salvage" | "disenchant" | "gold";

/** Classe para a bancada de recuperação: decide qual moeda de qualidade sai. */
export type SalvageClass = "armour" | "martial" | "caster";

export type DestinationRarity = "normal" | "magic" | "rare" | "unique";

export interface DestinationInput {
  rarity: DestinationRarity;
  /** Veredito local (raros) ou faixa de mercado (únicos). */
  value: "high" | "medium" | "low";
  quality: number;
  /** Encaixes de runa do item (com ou sem runa). */
  sockets: number;
  /** Runas/aprimoramentos encaixados: somem ao recuperar. */
  socketed: string[];
  salvageClass?: SalvageClass;
}

export interface DestinationRules {
  /** Qualidade mínima para valer a bancada só pela qualidade. */
  salvageMinQuality: number;
  /** Cada tantos % de qualidade rendem 1 moeda de qualidade. */
  qualityPerCurrency: number;
}

export const DESTINATION_RULES: DestinationRules = {
  salvageMinQuality: 10,
  qualityPerCurrency: 5,
};

export type Yield =
  | { kind: "artificer-shard"; count: number }
  | { kind: "quality-currency"; salvageClass: SalvageClass; count: number }
  | { kind: "transmutation-shard" }
  | { kind: "regal-shard" }
  | { kind: "chance-shard" }
  | { kind: "gold" };

export interface Destination {
  kind: DestinationKind;
  yields: Yield[];
  /** Runas que seriam destruídas na bancada. */
  lost: string[];
}

export function itemDestination(
  input: DestinationInput,
  rules: DestinationRules = DESTINATION_RULES,
): Destination {
  if (input.value === "high") {
    return { kind: "trade", yields: [], lost: [] };
  }

  if (input.value === "medium") {
    return { kind: "check-price", yields: [], lost: [] };
  }

  const salvage = salvageYields(input, rules);
  const worthSalvage =
    input.sockets > 0 ||
    (input.salvageClass !== undefined &&
      input.quality >= rules.salvageMinQuality);

  if (worthSalvage && salvage.length) {
    return { kind: "salvage", yields: salvage, lost: input.socketed };
  }

  const shard = disenchantYield(input.rarity);

  if (shard) {
    return { kind: "disenchant", yields: [shard], lost: [] };
  }

  return { kind: "gold", yields: [{ kind: "gold" }], lost: [] };
}

function salvageYields(
  input: DestinationInput,
  rules: DestinationRules,
): Yield[] {
  const yields: Yield[] = [];

  if (input.sockets > 0) {
    yields.push({ kind: "artificer-shard", count: input.sockets });
  }

  const quality = Math.floor(input.quality / rules.qualityPerCurrency);

  if (input.salvageClass && quality > 0) {
    yields.push({
      kind: "quality-currency",
      salvageClass: input.salvageClass,
      count: quality,
    });
  }

  return yields;
}

/** Item normal não desencanta: só vende por ouro. */
function disenchantYield(rarity: DestinationRarity): Yield | null {
  switch (rarity) {
    case "magic":
      return { kind: "transmutation-shard" };
    case "rare":
      return { kind: "regal-shard" };
    case "unique":
      return { kind: "chance-shard" };
    default:
      return null;
  }
}
