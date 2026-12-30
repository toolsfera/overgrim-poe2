import { ItemRarity, type ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { ESSENCE_SLOTS, type EssenceSlot } from "../../core/crafting/essences";
import type {
  DiagnosisItem,
  DiagnosisMod,
} from "../../core/crafting/item-diagnosis";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { categorySlot, salvageClass } from "./item-slot";
import { itemModTiers } from "./mod-tier-input";
import { itemLines, modLabel } from "./rare-input";

const RARITY: Record<string, DiagnosisItem["rarity"]> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
  [ItemRarity.Unique]: "unique",
};

/** Tipo de peça das tabelas de essência: armaduras pelo slot, armas pela classe do jogo. */
export function essenceSlotOf(category?: string): EssenceSlot | undefined {
  const slot = categorySlot(category);

  if (slot && Object.hasOwn(ESSENCE_SLOTS, slot)) {
    return slot as EssenceSlot;
  }

  if (!category) {
    return undefined;
  }

  return (Object.keys(ESSENCE_SLOTS) as EssenceSlot[]).find((id) =>
    (ESSENCE_SLOTS[id] as readonly string[]).includes(category),
  );
}

/**
 * O item do Ctrl+D no formato do diagnóstico de crafting. Os dados de tier dizem o
 * lado (prefixo/sufixo) e o tier de cada mod; sem eles, o lado fica desconhecido.
 */
export function diagnosisItemOf(
  item: ParsedItem,
  tiers?: ModTierData,
): DiagnosisItem {
  const lines = itemLines(item);
  const tierRows = tiers ? (itemModTiers(item, tiers) ?? []) : [];
  const mods: DiagnosisMod[] = item.newMods
    .filter(
      (mod) =>
        mod.info.type === ModifierType.Explicit ||
        mod.info.type === ModifierType.Fractured ||
        mod.info.type === ModifierType.Desecrated,
    )
    .map((mod) => {
      const tier = tierRows.find((row) => row.modifier === mod);
      const gen =
        tier?.gen ??
        (mod.info.generation === "prefix" || mod.info.generation === "suffix"
          ? mod.info.generation
          : undefined);
      return {
        label: modLabel(mod, lines),
        gen,
        rank: tier?.report?.rank,
        bestRankAtLevel: tier?.report?.bestRankAtLevel,
        fractured: mod.info.type === ModifierType.Fractured,
        desecrated: mod.info.type === ModifierType.Desecrated,
        refs: mod.stats.map((stat) => stat.stat.ref),
        group: tier?.report?.current?.group ?? tier?.report?.best.group,
      };
    });
  return {
    rarity: RARITY[item.rarity ?? ""] ?? "other",
    corrupted: Boolean(item.isCorrupted),
    mirrored: Boolean(item.isMirrored),
    sanctified: Boolean(item.isSanctified),
    slot: essenceSlotOf(item.category),
    mods,
    quality: item.quality ?? 0,
    // A mesma classe da bancada de recuperação decide a moeda de qualidade.
    qualityClass: salvageClass(item.category),
    base: item.info.refName,
    itemLevel: item.itemLevel,
    sockets: item.augmentSockets
      ? {
          current: item.augmentSockets.current,
          max: item.augmentSockets.normal,
        }
      : undefined,
  };
}
