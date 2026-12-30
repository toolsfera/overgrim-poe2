import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import type { ParsedModifier } from "@/parser/advanced-mod-desc";
import {
  tierLadder,
  tierReport,
  type ModTierData,
  type RolledMod,
  type TierReport,
} from "../../core/crafting/mod-tiers";
import { itemLines, modLabel } from "./rare-input";

export interface ItemModTier {
  /** O mod do item de onde veio (para casar com a linha do filtro). */
  modifier: ParsedModifier;
  /** Texto do mod com o valor rolado, como o EE2 mostra. */
  label: string;
  gen?: "prefix" | "suffix";
  fractured: boolean;
  /** Sem relatório: o mod não bate com nenhum tier conhecido da peça. */
  report?: TierReport;
}

const ROLLED = new Set<ModifierType>([
  ModifierType.Explicit,
  ModifierType.Fractured,
]);

/** Até quantas combinações de ids testar num mod (stats com mais de um id). */
const MAX_COMBINATIONS = 16;

/** Mágicos e raros de equipamento: os itens que ainda se crafta. */
export function canShowModTiers(item: ParsedItem): boolean {
  return (
    (item.rarity === ItemRarity.Magic || item.rarity === ItemRarity.Rare) &&
    item.category !== ItemCategory.Map &&
    item.newMods.some((mod) => ROLLED.has(mod.info.type))
  );
}

function tradeHashes(mod: ParsedModifier): number[][] {
  return mod.stats.map((stat) => {
    const ids = stat.stat.trade.ids;
    const list = ids.explicit ?? ids.fractured ?? [];
    return list
      .map((id) => Number(id.split(".stat_")[1]))
      .filter((value) => Number.isFinite(value));
  });
}

/** Todas as escolhas de um id por stat (a maioria dos mods tem uma só). */
function combinations(options: number[][]): number[][] {
  let out: number[][] = [[]];

  for (const ids of options) {
    if (!ids.length) {
      return [];
    }

    out = out.flatMap((prefix) => ids.map((id) => [...prefix, id]));

    if (out.length > MAX_COMBINATIONS) {
      out = out.slice(0, MAX_COMBINATIONS);
    }
  }

  return out;
}

function rolledOf(mod: ParsedModifier, hashes: number[]): RolledMod {
  const rolled: RolledMod = { gameTier: mod.info.tier };
  const i = mod.stats.findIndex((stat) => stat.roll);
  const roll = mod.stats[i]?.roll;

  if (roll) {
    rolled.hash = hashes[i];
    rolled.value = roll.value;

    // Sem a cópia avançada a faixa é o próprio valor: não serve para achar o tier.
    if (roll.min !== roll.max) {
      rolled.min = roll.min;
      rolled.max = roll.max;
    }
  }

  return rolled;
}

/**
 * Para cada mod rolado: em que tier ele está, quantos existem nesta base e qual o
 * melhor que o nível do item permite. Undefined se a base não está nos dados.
 */
export function itemModTiers(
  item: ParsedItem,
  data: ModTierData,
): ItemModTier[] | undefined {
  if (!canShowModTiers(item)) {
    return undefined;
  }

  const base = data.bases[item.info.refName];

  if (!base) {
    return undefined;
  }

  const tags = new Set(base.tags);
  const lines = itemLines(item);

  return item.newMods
    .filter((mod) => ROLLED.has(mod.info.type))
    .map((mod) => {
      const gens: Array<"prefix" | "suffix"> =
        mod.info.generation === "prefix" || mod.info.generation === "suffix"
          ? [mod.info.generation]
          : ["prefix", "suffix"];
      const entry: ItemModTier = {
        modifier: mod,
        label: modLabel(mod, lines),
        gen: gens.length === 1 ? gens[0] : undefined,
        fractured: mod.info.type === ModifierType.Fractured,
      };

      for (const gen of gens) {
        for (const hashes of combinations(tradeHashes(mod))) {
          const ladder = tierLadder(data, { gen, hashes }, tags);

          if (!ladder.length) {
            continue;
          }

          entry.gen = gen;
          entry.report = tierReport(
            ladder,
            rolledOf(mod, hashes),
            item.itemLevel,
          );
          return entry;
        }
      }

      return entry;
    });
}

/** Ids de trade de todos os mods rolados do item (para marcar no "Mods por base"). */
export function itemModHashes(item: ParsedItem): number[] {
  return item.newMods
    .filter((mod) => ROLLED.has(mod.info.type))
    .flatMap((mod) => tradeHashes(mod).flat());
}
