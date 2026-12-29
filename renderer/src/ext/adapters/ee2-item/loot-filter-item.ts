import { ItemRarity, type ParsedItem } from "@/parser";
import type { FilterItem } from "../../core/loot-filter/types";
import { baseDefences } from "../ee2-data/build-filter";
import { filterClassOfCategory } from "../ee2-data/weapon-class";

const RARITY: Partial<Record<ItemRarity, FilterItem["rarity"]>> = {
  [ItemRarity.Normal]: "Normal",
  [ItemRarity.Magic]: "Magic",
  [ItemRarity.Rare]: "Rare",
  [ItemRarity.Unique]: "Unique",
};

/** Classe do filtro: linha `Item Class:` em inglês, senão a do mapa de categorias. */
function itemClassOf(item: ParsedItem, baseType: string): string | undefined {
  const line = /^Item Class: (.+)$/m.exec(item.rawText);

  if (line) {
    return line[1].trim();
  }

  return item.category
    ? filterClassOfCategory(item.category, baseType)
    : undefined;
}

/**
 * Converte o item parseado (EN ou PT) no item do simulador de filtro.
 * `null` quando não dá para mapear (sem base em inglês ou sem classe).
 */
export function toFilterItem(
  item: ParsedItem,
  areaLevel: number,
): FilterItem | null {
  // Em únicos, `info` é o único; a base está em `unique.base`.
  const baseType = item.info.unique?.base ?? item.info.refName;

  if (!baseType) {
    return null;
  }

  const itemClass = itemClassOf(item, baseType);

  if (!itemClass) {
    return null;
  }

  const filterItem: FilterItem = {
    itemClass,
    baseType,
    rarity: (item.rarity && RARITY[item.rarity]) ?? "Normal",
    areaLevel,
    identified: !item.isUnidentified,
    corrupted: !!item.isCorrupted,
    mirrored: !!item.isMirrored,
  };

  if (item.itemLevel !== undefined) {
    filterItem.itemLevel = item.itemLevel;
  }

  if (item.quality !== undefined) {
    filterItem.quality = item.quality;
  }

  if (item.gemSockets) {
    filterItem.sockets = item.gemSockets.number;
  }

  if (item.stackSize) {
    filterItem.stackSize = item.stackSize.value;
  }

  if (item.info.w !== undefined) {
    filterItem.width = item.info.w;
  }

  if (item.info.h !== undefined) {
    filterItem.height = item.info.h;
  }

  const waystoneTier = item.mapTier ?? item.info.map?.tier;

  if (waystoneTier !== undefined) {
    filterItem.waystoneTier = waystoneTier;
  }

  if (item.gemLevel !== undefined) {
    filterItem.gemLevel = item.gemLevel;
  }

  if (item.info.armour || item.info.unique) {
    filterItem.baseDefences = baseDefences(baseType);
  }

  return filterItem;
}
