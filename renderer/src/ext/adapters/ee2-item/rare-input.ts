import { cleanEffect } from "../ee2-data/clean-text";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import type { ParsedModifier } from "@/parser/advanced-mod-desc";
import type { RareEstimateInput } from "../../core/pricing/rare-estimate";
import { statLabel, statLabelFromLines } from "./stat-label";
import { itemSlot } from "./item-slot";

/** Mods que o jogador pode ter rolado: explícitos e fraturados. */
const ROLLED = new Set<ModifierType>([
  ModifierType.Explicit,
  ModifierType.Fractured,
]);

/** Raros de equipamento; waystones têm o veredito próprio. */
export function isEstimableRare(item: ParsedItem): boolean {
  return item.rarity === ItemRarity.Rare && item.category !== ItemCategory.Map;
}

/** Sem a cópia avançada (Ctrl+Alt+C) o jogo não informa tiers e a estimativa não tem base. */
export function hasModTiers(item: ParsedItem): boolean {
  return item.newMods.some(
    (m) => ROLLED.has(m.info.type) && m.info.tier !== undefined,
  );
}

export function rareInputFromItem(item: ParsedItem): RareEstimateInput {
  return {
    canCraft: !item.isCorrupted && !item.isUnmodifiable,
    slot: itemSlot(item),
    itemLevel: item.itemLevel,
    mods: item.newMods
      .filter((m) => ROLLED.has(m.info.type))
      .map((m) => {
        const hasGemLevel = m.stats.some((s) =>
          /\blevel of all .*skills?\b/i.test(
            `${s.translation.string} ${s.stat.ref}`,
          ),
        );
        const tags =
          hasGemLevel && !m.info.tags.some((tag) => tag.toLowerCase() === "gem")
            ? [...m.info.tags, "gem"]
            : m.info.tags;
        return {
          generation:
            m.info.generation === "prefix" || m.info.generation === "suffix"
              ? m.info.generation
              : undefined,
          tier: m.info.tier,
          tags,
          label: modLabel(m, itemLines(item)),
        };
      }),
  };
}

/** Texto do mod com os valores rolados no lugar de `#`. */
export function modLabel(
  mod: ParsedModifier,
  lines: readonly string[] = [],
): string {
  return cleanEffect(
    mod.stats
      .map(
        (s) =>
          statLabelFromLines(s.translation.string, lines) ??
          statLabel(
            s.translation.string,
            // Texto "reduced" com valor guardado negativo: mostra como o jogo (35% reduced).
            s.roll && s.translation.negate ? -s.roll.value : s.roll?.value,
          ),
      )
      .join(" / "),
  );
}

/** Linhas do texto copiado do item, para achar os números dos mods de dois valores. */
export function itemLines(item: ParsedItem): string[] {
  return item.rawText.split(/\r?\n/);
}
