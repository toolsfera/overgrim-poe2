import type { ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import {
  equippedForCategory,
  guideBaseFor,
  guidePrioritiesFor,
  itemSlot,
} from "./item-slot";
import { itemLines, modLabel } from "./rare-input";

/** Sem build carregada, manda só o item: a IA ainda avalia os mods e avisa o que falta. */
export function itemAiContext(item: ParsedItem, build: BuildAnalysis | null) {
  const lines = itemLines(item);
  return {
    item: {
      name: item.info.name,
      referenceName: item.info.refName,
      category: item.category,
      slot: itemSlot(item),
      rarity: item.rarity,
      itemLevel: item.itemLevel,
      requirements: item.requires,
      unidentified: item.isUnidentified,
      corrupted: Boolean(item.isCorrupted),
      quality: item.quality,
      armour: item.armourAR,
      evasion: item.armourEV,
      energyShield: item.armourES,
      blockChance: item.armourBLOCK,
      attacksPerSecond: item.weaponAS,
      averagePhysicalDamage: item.weaponPHYSICAL,
      averageElementalDamage: item.weaponELEMENTAL,
      criticalChance: item.weaponCRIT,
      gemLevel: item.gemLevel,
      runes: item.augmentSockets?.augments.flatMap((augment) =>
        augment ? [augment.name] : [],
      ),
      mods: item.newMods
        .filter((mod) => mod.info.type !== ModifierType.Pseudo)
        .map((mod) => ({
          text: modLabel(mod, lines),
          type: mod.info.type,
          tier: mod.info.tier,
        })),
      otherMods: item.unknownModifiers,
    },
    /** O que está equipado hoje nesse lugar, com os mods, para comparar. */
    equippedInSameSlot: build
      ? equippedForCategory(item.category, build.character)
      : [],
    build: build?.character ?? null,
    guide: build?.planName,
    /** "Stat Priority" do guia para este lugar (1 = mais importante). */
    guidePriorities: guidePrioritiesFor(item.category, build?.slots).map(
      (priority) => `${priority.rank}. ${priority.text}`,
    ),
    guideBase: guideBaseFor(item.category, build?.slots),
    findings: build?.findings ?? [],
  };
}
