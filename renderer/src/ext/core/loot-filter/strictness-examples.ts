import { simulateItem } from "./simulate";
import type { FilterDocument, FilterItem } from "./types";

export const PREVIEW_AREA_LEVEL = 82;
/** Até esta área o filtro usa as regras de campanha, que ignoram quase todo o rigor até o nível 3. */
export const CAMPAIGN_MAX_LEVEL = 64;
/** Primeiro nível de rigor que tira as regras de campanha. */
export const CAMPAIGN_STRICT_FROM = 4;

/**
 * A mesma amostra em todos os níveis, com itens que somem em rigor crescente.
 */
const items: {
  baseType: string;
  itemClass: string;
  uniqueName?: string;
}[] = [
  { baseType: "Suede Bracers", itemClass: "Gloves" },
  { baseType: "Scroll of Wisdom", itemClass: "Stackable Currency" },
  { baseType: "Silver Charm", itemClass: "Charms" },
  { baseType: "Orb of Transmutation", itemClass: "Stackable Currency" },
  {
    baseType: "Withered Wand",
    itemClass: "Wands",
    uniqueName: "The Wicked Quill",
  },
  {
    baseType: "Chiming Staff",
    itemClass: "Staves",
    uniqueName: "Sire of Shards",
  },
  { baseType: "Exalted Orb", itemClass: "Stackable Currency" },
  { baseType: "Divine Orb", itemClass: "Stackable Currency" },
];

export function simulateStrictnessExamples(
  doc: FilterDocument,
  areaLevel = PREVIEW_AREA_LEVEL,
) {
  return items.map(({ baseType, itemClass, uniqueName }) => {
    const item: FilterItem = {
      baseType,
      itemClass,
      rarity: uniqueName ? "Unique" : "Normal",
      areaLevel,
      itemLevel: areaLevel,
      stackSize: 1,
      quality: 0,
      sockets: 0,
      identified: false,
      mirrored: false,
      corrupted: false,
    };
    return { baseType, uniqueName, ...simulateItem(doc, item) };
  });
}
