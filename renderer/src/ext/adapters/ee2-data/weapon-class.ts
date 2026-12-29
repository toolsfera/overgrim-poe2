import { ITEM_BY_REF, ITEMS_ITERATOR } from "@/assets/data";
import { itemIcon } from "./crafting-text";
import type { EquipmentSlot } from "../../core/build-checker/types";

/**
 * Categoria do EE2 (`craftable.category` do items.ndjson) para o `Class` do
 * filtro de loot. Entradas marcadas com "(?)" não aparecem no filtro do
 * NeverSink: o nome é uma estimativa do nome do jogo.
 */
export const FILTER_CLASS_BY_CATEGORY: Readonly<Record<string, string>> = {
  "Amulet": "Amulets",
  "Augment": "Augment",
  "Belt": "Belts",
  "Body Armour": "Body Armours",
  "Boots": "Boots",
  "Bow": "Bows",
  "Buckler": "Bucklers",
  "Charm": "Charms",
  "CrestShield": "Crest Shields",
  "Crossbow": "Crossbows",
  "Dagger": "Daggers",
  "ExpeditionLogbook": "Expedition Logbook",
  "Fishing Rod": "Fishing Rods",
  "Flail": "Flails", // (?)
  "Focus": "Foci",
  "Gloves": "Gloves",
  "Helmet": "Helmets",
  "Incubator": "Incubators",
  "Jewel": "Jewels",
  "Map": "Waystones",
  "MapFragment": "Map Fragments",
  "Omen": "Omen",
  "One Hand Axe": "One Hand Axes", // (?)
  "One Hand Mace": "One Hand Maces",
  "One Hand Sword": "One Hand Swords",
  "PinnacleKey": "Pinnacle Keys",
  "QuestItem": "Quest Items",
  "Quiver": "Quivers",
  "Relic": "Relics", // (?)
  "Ring": "Rings",
  "Sceptre": "Sceptres",
  "Shield": "Tower Shields",
  "Spear": "Spears",
  "Staff": "Staves",
  "Support Skill Gem": "Support Gems",
  "Active Skill Gem": "Skill Gems",
  "MetaSkillGem": "Skill Gems",
  "Talisman": "Talismans",
  "Targe": "Targes",
  "TowerAugment": "Tablet",
  "TrapTool": "Traps",
  "Two Hand Axe": "Two Hand Axes", // (?)
  "Two Hand Mace": "Two Hand Maces",
  "Two Hand Sword": "Two Hand Swords",
  "UncutSkillGem": "Uncut Gems", // (?)
  "VaultKey": "Vault Keys",
  "Wand": "Wands",
  "Warstaff": "Quarterstaves",
  "BrequelFruit": "Wombgifts",
  "Currency": "Stackable Currency",
  "SoulCore": "Augment",
  "AssassinCoin": "Coin", // (?)
};

/** Categorias que o EE2 junta e o filtro separa: a classe sai do nome da base. */
const FILTER_CLASS_BY_NAME: Readonly<Record<string, [RegExp, string][]>> = {
  Flask: [
    [/\bLife Flask$/, "Life Flasks"],
    [/\bMana Flask$/, "Mana Flasks"],
  ],
};

/**
 * `Class` do filtro para uma categoria do EE2; best-effort se desconhecida. `baseType`
 * (em inglês) resolve as categorias que o EE2 não separa, como os frascos.
 */
export function filterClassOfCategory(
  category: string,
  baseType = "",
): string | undefined {
  return (
    FILTER_CLASS_BY_CATEGORY[category] ??
    FILTER_CLASS_BY_NAME[category]?.find(([name]) => name.test(baseType))?.[1]
  );
}

/** `Class` do filtro para uma base em inglês (ex.: "Ironwood Shortbow" -> "Bows"). */
export function filterClassOfBase(baseTypeEnglish: string): string | undefined {
  const category = ITEM_BY_REF("ITEM", baseTypeEnglish)?.[0]?.craftable
    ?.category;
  return category === undefined
    ? undefined
    : filterClassOfCategory(category, baseTypeEnglish);
}

const sampleCache = new Map<string, string | undefined>();

/**
 * Uma base real (nome em inglês) de uma `Class` do filtro, para o rótulo de exemplo
 * de blocos que não listam `BaseType` (ex.: "Fishing Rods" -> "Fishing Rod").
 */
export function sampleBaseOfClass(filterClass: string): string | undefined {
  if (sampleCache.has(filterClass)) {
    return sampleCache.get(filterClass);
  }

  let found: string | undefined;

  for (const [category, cls] of Object.entries(FILTER_CLASS_BY_CATEGORY)) {
    if (cls !== filterClass) {
      continue;
    }

    for (const item of ITEMS_ITERATOR(`"category": "${category}"`)) {
      if (item.namespace === "ITEM") {
        found = item.refName;
        break;
      }
    }

    if (found) {
      break;
    }
  }

  sampleCache.set(filterClass, found);
  return found;
}

/** A base de cada classe com a arte mais clara de reconhecer num quadro pequeno. */
const ART_BASE: Readonly<Record<string, string>> = {
  "Amulets": "Gold Amulet",
  "Belts": "Plate Belt",
  "Rings": "Ruby Ring",
  "Helmets": "Imperial Greathelm",
  "Body Armours": "Warlord Cuirass",
  "Gloves": "Massive Mitts",
  "Boots": "Lionheart Greaves",
  "Foci": "Sacred Focus",
  "Quivers": "Serrated Quiver",
  "Tower Shields": "Vaal Tower Shield",
  "Crest Shields": "Painted Crest Shield",
  "Targes": "Carved Targe",
  "Bucklers": "Ridged Buckler",
  "Bows": "Zealot Bow",
  "Crossbows": "Makeshift Crossbow",
  "Wands": "Volatile Wand",
  "Staves": "Pyrophyte Staff",
  "Sceptres": "Shrine Sceptre",
  "Spears": "Striking Spear",
  "Quarterstaves": "Guardian Quarterstaff",
  "Talismans": "Voltfang Talisman",
  "One Hand Maces": "Structured Hammer",
  "Two Hand Maces": "Snakewood Greathammer",
};

const artCache = new Map<string, string | undefined>();

/** A arte de uma base da `Class` do filtro, para escolher a classe pela imagem. */
export function artOfClass(filterClass: string): string | undefined {
  if (artCache.has(filterClass)) {
    return artCache.get(filterClass);
  }

  let art = itemIcon(ART_BASE[filterClass] ?? "");

  for (const [category, cls] of Object.entries(FILTER_CLASS_BY_CATEGORY)) {
    if (art || cls !== filterClass) {
      continue;
    }

    for (const item of ITEMS_ITERATOR(`"category": "${category}"`)) {
      if (item.namespace !== "ITEM") {
        continue;
      }

      art = itemIcon(item.refName);

      if (art) {
        break;
      }
    }
  }

  artCache.set(filterClass, art);
  return art;
}

/** Nome da base no idioma do jogo (o filtro usa o inglês). */
export function localizedBaseName(baseTypeEnglish: string): string {
  const item =
    ITEM_BY_REF("ITEM", baseTypeEnglish) ?? ITEM_BY_REF("GEM", baseTypeEnglish);
  return item?.[0]?.name ?? baseTypeEnglish;
}

const WEAPON_SLOTS: ReadonlySet<string> = new Set<EquipmentSlot>([
  "weapon1",
  "weapon2",
]);

/** Classes de arma/offhand que o build usa, únicas e ordenadas. */
export function weaponClassesOfBuild(
  items: { slot: string; baseType?: string }[],
): string[] {
  const classes = new Set<string>();

  for (const item of items) {
    if (!WEAPON_SLOTS.has(item.slot) || !item.baseType) {
      continue;
    }

    const filterClass = filterClassOfBase(item.baseType);

    if (filterClass) {
      classes.add(filterClass);
    }
  }

  return [...classes].sort();
}
