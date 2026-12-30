import { ITEMS_ITERATOR } from "@/assets/data";
import { filterClassOfCategory } from "../../adapters/ee2-data/weapon-class";
import { categorySlot } from "../../adapters/ee2-item/item-slot";
import type { PersonalHighlight } from "../../core/loot-filter/types";

/** Base de equipamento que pode virar destaque, com o nome no idioma do jogo. */
export type BaseChoice = Pick<PersonalHighlight, "baseType" | "itemClass"> & {
  name: string;
};

export function equipmentBases(): BaseChoice[] {
  const bases = new Map<string, BaseChoice>();

  for (const item of ITEMS_ITERATOR('"craftable"')) {
    const category = item.craftable?.category;

    if (
      item.namespace !== "ITEM" ||
      !category ||
      !item.refName ||
      !categorySlot(category)
    ) {
      continue;
    }

    const itemClass = filterClassOfCategory(category, item.refName);

    if (itemClass) {
      bases.set(item.refName, {
        baseType: item.refName,
        itemClass,
        name: item.name,
      });
    }
  }

  return [...bases.values()].sort((left, right) =>
    left.name.localeCompare(right.name),
  );
}
