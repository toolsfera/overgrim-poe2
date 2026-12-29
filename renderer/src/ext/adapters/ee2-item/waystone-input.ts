import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import {
  statSourcesTotal,
  translateStatWithRoll,
  type StatCalculated,
} from "@/parser/modifiers";
import type {
  WaystoneInput,
  WaystoneMod,
  WaystoneProperty,
} from "../../core/waystone/types";
import { statLabel } from "./stat-label";

/** Waystones avaliáveis: mapas não únicos (únicos têm mods fixos e não são "rolados"). */
export function isEvaluableWaystone(item: ParsedItem): boolean {
  return (
    item.category === ItemCategory.Map && item.rarity !== ItemRarity.Unique
  );
}

/** Converte o item parseado pelo EE2 na entrada do motor de waystone. */
export function waystoneInputFromItem(item: ParsedItem): WaystoneInput {
  const properties: Partial<Record<WaystoneProperty, number>> = {
    packSize: item.mapPackSize,
    itemRarity: item.mapItemRarity,
    magicMonsters: item.mapMagicMonsters,
    rareMonsters: item.mapRareMonsters,
    waystoneDropChance: item.mapDropChance,
    monsterRarity: item.mapMonsterRarity,
    monsterEffectiveness: item.mapEffectiveness,
    revives: item.mapRevives,
  };

  return {
    tier: item.mapTier,
    properties: Object.fromEntries(
      Object.entries(properties).filter(([, value]) => value !== undefined),
    ),
    mods: item.statsByType.map(toWaystoneMod),
  };
}

function toWaystoneMod(calc: StatCalculated): WaystoneMod {
  const roll = statSourcesTotal(calc.sources);
  return {
    statRef: calc.stat.ref,
    roll: roll?.value,
    label: labelFor(calc, roll),
  };
}

/** Mesmo texto que o map-check do EE2 mostra, com o valor no lugar do `#`. */
function labelFor(
  calc: StatCalculated,
  roll: ReturnType<typeof statSourcesTotal>,
): string {
  const translation = translateStatWithRoll(calc, roll);

  if (roll === undefined) {
    return translation.string;
  }

  const shown = translation.negate ? -roll.value : roll.value;
  return statLabel(translation.string, shown);
}
