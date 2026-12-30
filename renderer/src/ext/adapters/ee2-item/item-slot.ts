import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { ITEM_BY_REF } from "@/assets/data";
import {
  ARMOUR,
  MARTIAL_WEAPON,
  WEAPON,
  WEAPON_TWO_HANDED_MELEE,
} from "@/parser/meta";
import type {
  CharacterSnapshot,
  EquipmentSlot,
} from "../../core/build-checker/types";
import {
  mergePriorities,
  type SlotRecommendations,
} from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import type {
  DestinationInput,
  DestinationRarity,
  SalvageClass,
} from "../../core/pricing/item-destination";

/** Tipo de peça do item no vocabulário dos pesos (`slotTagWeights` e `combos`). */
export function itemSlot(item: ParsedItem): string | undefined {
  return categorySlot(item.category);
}

/** O mesmo, só pela categoria (o que a Oficina guarda do item fixado). */
export function categorySlot(category?: string): string | undefined {
  if (!category) {
    return undefined;
  }

  if (MARTIAL_WEAPON.has(category as ItemCategory)) {
    return "weapon-martial";
  }

  if (WEAPON.has(category as ItemCategory)) {
    return "weapon-caster";
  }

  switch (category as ItemCategory) {
    case ItemCategory.Helmet:
      return "helmet";
    case ItemCategory.BodyArmour:
      return "body";
    case ItemCategory.Gloves:
      return "gloves";
    case ItemCategory.Boots:
      return "boots";
    case ItemCategory.Belt:
      return "belt";
    case ItemCategory.Ring:
      return "ring";
    case ItemCategory.Amulet:
      return "amulet";
    case ItemCategory.Quiver:
      return "quiver";
    case ItemCategory.Focus:
      return "focus";
    case ItemCategory.Buckler:
    case ItemCategory.TowerShield:
    case ItemCategory.Targe:
    case ItemCategory.CrestShield:
      return "shield";
    default:
      return undefined;
  }
}

const EQUIPPED_IN: Record<string, EquipmentSlot[]> = {
  "weapon-martial": ["weapon1"],
  "weapon-caster": ["weapon1"],
  "focus": ["weapon2"],
  "shield": ["weapon2"],
  "quiver": ["weapon2"],
  "ring": ["ring1", "ring2"],
  "helmet": ["helmet"],
  "body": ["body"],
  "gloves": ["gloves"],
  "boots": ["boots"],
  "belt": ["belt"],
  "amulet": ["amulet"],
};

/**
 * A "Stat Priority" do guia para o lugar onde este tipo de item vai (os dois anéis
 * juntos). Sem guia carregado, lista vazia.
 */
export function guidePrioritiesFor(
  category: string | undefined,
  slots: SlotRecommendations | undefined,
): StatPriority[] {
  if (!slots) {
    return [];
  }

  const where = EQUIPPED_IN[categorySlot(category) ?? ""] ?? [];
  return mergePriorities(where.map((slot) => slots[slot]));
}

/** A dica de atributo da base do guia ("Int", "Str/Int"), se houver. */
export function guideAttributeHintFor(
  category: string | undefined,
  slots: SlotRecommendations | undefined,
): string | undefined {
  const where = EQUIPPED_IN[categorySlot(category) ?? ""] ?? [];
  return where.map((slot) => slots?.[slot]?.attributeHint).find(Boolean);
}

/** A única que o guia pede para este lugar, se houver. */
export function guideUniqueFor(
  category: string | undefined,
  slots: SlotRecommendations | undefined,
): string | undefined {
  const where = EQUIPPED_IN[categorySlot(category) ?? ""] ?? [];
  return where.map((slot) => slots?.[slot]?.uniqueName).find(Boolean);
}

/** Todas as bases do guia nos lugares desta peça; arma pode ir nas duas mãos. */
export function guideBasesFor(
  category: string | undefined,
  slots: SlotRecommendations | undefined,
): string[] {
  const kind = categorySlot(category) ?? "";
  const where: EquipmentSlot[] = kind.startsWith("weapon")
    ? ["weapon1", "weapon2"]
    : (EQUIPPED_IN[kind] ?? []);
  return where.flatMap((slot) => slots?.[slot]?.baseType ?? []);
}

/** A base que o guia recomenda para este lugar, se houver. */
export function guideBaseFor(
  category: string | undefined,
  slots: SlotRecommendations | undefined,
): string | undefined {
  const where = EQUIPPED_IN[categorySlot(category) ?? ""] ?? [];
  return where.map((slot) => slots?.[slot]?.baseType).find(Boolean);
}

/**
 * O que o personagem usa hoje no lugar onde esta peça entraria (dois anéis para um
 * anel, as duas mãos de quem luta com duas armas), com os mods lidos do PoB: a IA compara com isso.
 */
export function equippedForCategory(
  category: string | undefined,
  character: CharacterSnapshot,
) {
  const slots = equipSlots(category, character);
  return character.items.filter((item) => slots.includes(item.slot));
}

const TWO_HANDED = new Set<string>([
  ...WEAPON_TWO_HANDED_MELEE,
  ItemCategory.Bow,
  ItemCategory.Crossbow,
  ItemCategory.Staff,
  ItemCategory.FishingRod,
]);

/**
 * Categoria de uma base do PoB. Mágicos trazem prefixo e sufixo no nome ("Heavy
 * Greatclub of the Fox"): vale o maior trecho de palavras que é uma base.
 */
export function categoryOfBase(name: string): string | undefined {
  const words = name.split(" ");

  for (let size = words.length; size > 0; size--) {
    for (let index = 0; index + size <= words.length; index++) {
      const base = words.slice(index, index + size).join(" ");
      const category = ITEM_BY_REF("ITEM", base)?.[0]?.craftable?.category;

      if (category) {
        return category;
      }
    }
  }

  return undefined;
}

/**
 * O personagem pode usar esta peça de mão secundária com a arma que tem? Um lugar vazio
 * ao lado de uma arma de duas mãos não está livre, e aljava só vai com arco. Se ele já
 * usa uma peça do mesmo tipo, pode. Peças de outros lugares: sempre.
 */
export function fitsWithWeapon(
  category: string | undefined,
  character: Pick<CharacterSnapshot, "items">,
): boolean {
  const slot = categorySlot(category);

  if (!slot || !EQUIPPED_IN[slot]?.includes("weapon2")) {
    return true;
  }

  const inSlot = (where: EquipmentSlot) =>
    character.items.find((item) => item.slot === where)?.baseType;
  const offhand = inSlot("weapon2");

  if (offhand && categorySlot(categoryOfBase(offhand)) === slot) {
    return true;
  }

  const weapon = inSlot("weapon1");

  if (!weapon) {
    return slot !== "quiver";
  }

  const weaponCategory = categoryOfBase(weapon);

  if (slot === "quiver") {
    return weaponCategory === ItemCategory.Bow;
  }

  return weaponCategory !== undefined && !TWO_HANDED.has(weaponCategory);
}

/**
 * Lugares em que a peça pode entrar: os dois anéis, ou as duas mãos quando o personagem
 * já usa uma arma de uma mão em cada.
 */
export function equipSlots(
  category: string | undefined,
  character: Pick<CharacterSnapshot, "items">,
): EquipmentSlot[] {
  const slot = categorySlot(category) ?? "";
  const slots = EQUIPPED_IN[slot] ?? [];

  if (!slot.startsWith("weapon") || TWO_HANDED.has(category!)) {
    return slots;
  }

  const offhand = character.items.find((i) => i.slot === "weapon2")?.baseType;
  const dual =
    offhand && categorySlot(categoryOfBase(offhand))?.startsWith("weapon");
  return dual ? ["weapon1", "weapon2"] : slots;
}

/**
 * Pôr esta arma esvazia a mão secundária? Arco e aljava andam juntos, e quem já usa duas
 * mãos com algo na outra tem uma passiva que permite.
 */
export function needsBothHands(
  category: string | undefined,
  character: Pick<CharacterSnapshot, "items">,
): boolean {
  if (!category || !TWO_HANDED.has(category)) {
    return false;
  }

  const base = (where: EquipmentSlot) => {
    const name = character.items.find((i) => i.slot === where)?.baseType;
    return name ? categoryOfBase(name) : undefined;
  };
  const offhand = base("weapon2");

  if (category === ItemCategory.Bow) {
    return offhand !== ItemCategory.Quiver;
  }

  return (
    !TWO_HANDED.has(base("weapon1") ?? "") || offhand === ItemCategory.Quiver
  );
}

/**
 * Moeda de qualidade que a bancada devolve: armaduras dão Sucata de Armeiro,
 * armas marciais Pedra de Amolar e armas de conjurador Gravador de Arcanista.
 */
export function salvageClass(category?: string): SalvageClass | undefined {
  if (!category) {
    return undefined;
  }

  if (ARMOUR.has(category as ItemCategory)) {
    return "armour";
  }

  if (MARTIAL_WEAPON.has(category as ItemCategory)) {
    return "martial";
  }

  if (WEAPON.has(category as ItemCategory)) {
    return "caster";
  }

  return undefined;
}

const RARITY: Partial<Record<ItemRarity, DestinationRarity>> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
  [ItemRarity.Unique]: "unique",
};

/** Itens em que o destino faz sentido: equipamento identificado. */
export function hasDestination(item: ParsedItem): boolean {
  return (
    RARITY[item.rarity!] !== undefined &&
    (itemSlot(item) !== undefined ||
      salvageClass(item.category) !== undefined) &&
    !item.isUnidentified
  );
}

export function destinationInput(
  item: ParsedItem,
  value: DestinationInput["value"],
): DestinationInput {
  const sockets = item.augmentSockets;
  return {
    rarity: RARITY[item.rarity!] ?? "normal",
    value,
    quality: item.quality ?? 0,
    sockets: sockets?.current ?? 0,
    socketed: (sockets?.augments ?? [])
      .filter(
        (augment): augment is NonNullable<typeof augment> => augment !== null,
      )
      .map((augment) => augment.name),
    salvageClass: salvageClass(item.category),
  };
}
