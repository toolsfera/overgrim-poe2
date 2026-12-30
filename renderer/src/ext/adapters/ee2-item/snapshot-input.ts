import {
  ItemCategory,
  ItemRarity,
  parseClipboard,
  type ParsedItem,
} from "@/parser";
import type { ParsedModifier } from "@/parser/advanced-mod-desc";
import { ModifierType } from "@/parser/modifiers";
import type {
  ItemSnapshot,
  SnapshotRarity,
  SnapshotStat,
} from "../../core/crafting/item-diff";
import { itemSlot } from "./item-slot";
import { itemLines, modLabel } from "./rare-input";

const RARITY: Record<string, SnapshotRarity> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
  [ItemRarity.Unique]: "unique",
};

const TYPE: Partial<Record<ModifierType, SnapshotStat["type"]>> = {
  [ModifierType.Implicit]: "implicit",
  [ModifierType.Enchant]: "enchant",
  [ModifierType.Explicit]: "explicit",
  [ModifierType.Fractured]: "fractured",
  [ModifierType.Desecrated]: "desecrated",
};

/** Peças que recebem moeda, além das de vestir. */
const CRAFTED = new Set<ItemCategory>([
  ItemCategory.Jewel,
  ItemCategory.Map,
  ItemCategory.Tablet,
  ItemCategory.Flask,
  ItemCategory.Charm,
]);

function statsOf(
  mod: ParsedModifier,
  type: SnapshotStat["type"],
  lines: string[],
): SnapshotStat[] {
  return mod.stats.map((stat) => ({
    ref: stat.stat.ref,
    type,
    label: modLabel({ ...mod, stats: [stat] }, lines),
    value: stat.roll?.value,
  }));
}

export function snapshotOf(
  item: ParsedItem,
  position: number,
): ItemSnapshot | null {
  const { category } = item;

  if (!category || item.isUnidentified) {
    return null;
  }

  if (!itemSlot(item) && !CRAFTED.has(category)) {
    return null;
  }

  const lines = itemLines(item);
  const damage =
    (item.weaponPHYSICAL ?? 0) +
    (item.weaponELEMENTAL ?? 0) +
    (item.weaponCHAOS ?? 0);
  return {
    at: position,
    name:
      "name" in item && typeof item.name === "string"
        ? item.name
        : item.info.name,
    base: item.info.refName,
    category,
    itemLevel: item.itemLevel,
    rarity: RARITY[item.rarity ?? ""] ?? "other",
    corrupted: Boolean(item.isCorrupted),
    stats: item.newMods.flatMap((mod) => {
      // Runas ficam de fora: pôr uma runa não é um passo do craft.
      const type = TYPE[mod.info.type];
      return type ? statsOf(mod, type, lines) : [];
    }),
    props: {
      armour: item.armourAR,
      evasion: item.armourEV,
      energyShield: item.armourES,
      dps:
        item.weaponAS && damage
          ? Math.round(item.weaponAS * damage)
          : undefined,
      spirit: item.weaponSPIRIT,
      quality: item.quality,
      sockets: item.augmentSockets?.current,
    },
  };
}

/**
 * O Ctrl+C simples não traz a linha `{ Prefix Modifier … }`, e sem ela o parser do EE2 não
 * lê os mods: comparar daria "perdeu tudo". Item normal não tem mods e serve dos dois jeitos.
 */
export function isSimpleCopy(text: string): boolean {
  const item = parseClipboard(text).unwrapOr(null);
  return (
    !!item &&
    (item.rarity === ItemRarity.Magic || item.rarity === ItemRarity.Rare) &&
    !item.isUnidentified &&
    !/^\{ .+ \}\s*$/m.test(text)
  );
}

/** Do texto copiado: o item da janela de preço pode ter runas e qualidade simuladas. */
export function snapshotFromText(
  text: string,
  position: number,
): ItemSnapshot | null {
  return parseClipboard(text)
    .map((item) => snapshotOf(item, position))
    .unwrapOr(null);
}
