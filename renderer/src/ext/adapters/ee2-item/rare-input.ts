import { CLIENT_STRINGS } from "@/assets/data";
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

/** Chaves canônicas usadas em `rare-estimate.json`. */
const CANONICAL_TAG_KEYS = new Set([
  "life",
  "energy shield",
  "defences",
  "resistance",
  "elemental",
  "chaos",
  "speed",
  "critical",
  "damage",
  "physical",
  "caster",
  "minion",
  "gem",
  "attribute",
  "mana",
]);

/** Mapeamento explícito de tags localizadas em PT (e variações sem acento) para inglês. */
const LOCALIZED_TAG_MAP: Record<string, string> = {
  "vida": "life",
  "escudo de energia": "energy shield",
  "defesas": "defences",
  "defesa": "defences",
  "armadura": "defences",
  "evasão": "defences",
  "evasao": "defences",
  "resistência": "resistance",
  "resistencia": "resistance",
  "resistências": "resistance",
  "resistencias": "resistance",
  "elemental": "elemental",
  "fogo": "elemental",
  "frio": "elemental",
  "eletricidade": "elemental",
  "caos": "chaos",
  "velocidade": "speed",
  "crítico": "critical",
  "critico": "critical",
  "dano": "damage",
  "físico": "physical",
  "fisico": "physical",
  "conjurador": "caster",
  "lacaio": "minion",
  "lacaios": "minion",
  "gema": "gem",
  "gemas": "gem",
  "habilidade": "gem",
  "habilidades": "gem",
  "atributo": "attribute",
  "atributos": "attribute",
  "mana": "mana",
};

function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function clientTagMap(): Record<string, string> {
  const map: Record<string, string> = {};
  const entries: Array<[string | undefined, string]> = [
    [CLIENT_STRINGS.LIFE_TAG, "life"],
    [CLIENT_STRINGS.MANA_TAG, "mana"],
    [CLIENT_STRINGS.ENERGY_SHIELD_TAG, "energy shield"],
    [CLIENT_STRINGS.ARMOUR_TAG, "defences"],
    [CLIENT_STRINGS.EVASION_TAG, "defences"],
    [CLIENT_STRINGS.PHYSICAL_TAG, "physical"],
    [CLIENT_STRINGS.FIRE_TAG, "elemental"],
    [CLIENT_STRINGS.COLD_TAG, "elemental"],
    [CLIENT_STRINGS.LIGHTNING_TAG, "elemental"],
    [CLIENT_STRINGS.CHAOS_TAG, "chaos"],
    [CLIENT_STRINGS.CASTER_TAG, "caster"],
    [CLIENT_STRINGS.SPEED_TAG, "speed"],
    [CLIENT_STRINGS.ATTRIBUTE_TAG, "attribute"],
    [CLIENT_STRINGS.MINION_TAG, "minion"],
  ];

  for (const [localized, canonical] of entries) {
    if (!localized) {
      continue;
    }

    const lower = localized.toLowerCase().trim();

    if (lower !== canonical) {
      map[lower] = canonical;
      map[stripAccents(lower)] = canonical;
    }
  }

  return map;
}

/** As tags que dá para ler no texto do mod em inglês. */
function inferredTags(text: string): string[] {
  const found: string[] = [];

  if (/\b(?:attack|cast|movement) speed\b/i.test(text)) {
    found.push("speed");
  }

  if (/\bcritical\b/i.test(text)) {
    found.push("critical");
  }

  if (/\b(?:increased .*damage|adds .* damage)\b/i.test(text)) {
    found.push("damage");

    if (/\bphysical\b/i.test(text)) {
      found.push("physical");
    }
  }

  if (/\bmaximum life\b/i.test(text)) {
    found.push("life");
  }

  if (/\benergy shield\b/i.test(text)) {
    found.push("energy shield");
  }

  if (/\bresistance\b/i.test(text) && !/\bpenetrates?\b/i.test(text)) {
    found.push("resistance");

    if (/\bchaos\b/i.test(text)) {
      found.push("chaos");
    }

    if (/\b(?:fire|cold|lightning|elemental)\b/i.test(text)) {
      found.push("elemental");
    }
  }

  return found;
}

/**
 * Converte tags localizadas (ex.: PT-BR do cliente) para as chaves canônicas em inglês
 * usadas em `rare-estimate.json`, preservando tags já em inglês e inferindo tags óbvias
 * a partir do texto/ref em inglês do stat.
 */
export function normalizeRareTags(
  rawTags: readonly string[],
  stats: ParsedModifier["stats"],
  dynamicMap = clientTagMap(),
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  const pushTag = (tag: string) => {
    const key = tag.toLowerCase().trim();

    if (!key || seen.has(key)) {
      return;
    }

    seen.add(key);
    out.push(tag);
  };

  for (const raw of rawTags) {
    const lower = raw.toLowerCase().trim();

    if (!lower) {
      continue;
    }

    if (CANONICAL_TAG_KEYS.has(lower)) {
      pushTag(raw);
      continue;
    }

    const stripped = stripAccents(lower);
    const mapped =
      dynamicMap[lower] ??
      dynamicMap[stripped] ??
      LOCALIZED_TAG_MAP[lower] ??
      LOCALIZED_TAG_MAP[stripped];
    pushTag(mapped ?? raw);
  }

  const combined = stats
    .map((stat) => `${stat.translation.string} ${stat.stat.ref}`)
    .join(" ");
  const recognized = out.some((tag) =>
    CANONICAL_TAG_KEYS.has(tag.toLowerCase()),
  );

  // Estas duas faltam até no cliente em inglês.
  if (/\blevel of all .*skills?\b/i.test(combined)) {
    pushTag("gem");
  }

  if (/\b(?:minion|allies in your presence)\b/i.test(combined)) {
    pushTag("minion");
  }

  // O jogo já disse do que o mod trata: o texto só completa quando nenhuma tag foi entendida.
  // Senão "penetra resistência" contaria como resistência.
  if (!recognized) {
    inferredTags(combined).forEach(pushTag);
  }

  return out;
}

/** Raros de equipamento; waystones têm o veredito próprio. */
export function isEstimableRare(item: ParsedItem): boolean {
  return item.rarity === ItemRarity.Rare && item.category !== ItemCategory.Map;
}

/** Sem a cópia avançada (Ctrl+Alt+C) o jogo não informa tiers e a estimativa não tem base. */
export function hasModTiers(item: ParsedItem): boolean {
  return item.newMods.some(
    (mod) => ROLLED.has(mod.info.type) && mod.info.tier !== undefined,
  );
}

export function rareInputFromItem(item: ParsedItem): RareEstimateInput {
  const clientTags = clientTagMap();
  return {
    canCraft: !item.isCorrupted && !item.isUnmodifiable,
    slot: itemSlot(item),
    itemLevel: item.itemLevel,
    mods: item.newMods
      .filter((mod) => ROLLED.has(mod.info.type))
      .map((mod) => ({
        generation:
          mod.info.generation === "prefix" || mod.info.generation === "suffix"
            ? mod.info.generation
            : undefined,
        tier: mod.info.tier,
        tags: normalizeRareTags(mod.info.tags, mod.stats, clientTags),
        label: modLabel(mod, itemLines(item)),
      })),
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
        (stat) =>
          statLabelFromLines(stat.translation.string, lines) ??
          statLabel(
            stat.translation.string,
            // Texto "reduced" com valor guardado negativo: mostra como o jogo (35% reduced).
            stat.roll && stat.translation.negate
              ? -stat.roll.value
              : stat.roll?.value,
          ),
      )
      .join(" / "),
  );
}

/** Linhas do texto copiado do item, para achar os números dos mods de dois valores. */
export function itemLines(item: ParsedItem): string[] {
  return item.rawText.split(/\r?\n/);
}
