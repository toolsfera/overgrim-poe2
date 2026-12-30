import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { ARMOUR, WEAPON, WEAPON_TWO_HANDED_MELEE } from "@/parser/meta";
import { ModifierType } from "@/parser/modifiers";

export type EndgameFinishKind =
  "quality" | "sockets" | "catalysts" | "anoint" | "desecrate" | "vaal";

export interface EndgameFinishStep {
  kind: EndgameFinishKind;
  risky?: boolean;
}

export interface EndgameFinishPlan {
  locked: boolean;
  steps: EndgameFinishStep[];
}

const MAX_QUALITY = 20;

const TWO_SOCKET_CATEGORIES = new Set<ItemCategory>([
  ItemCategory.BodyArmour,
  ItemCategory.Bow,
  ItemCategory.Crossbow,
  ItemCategory.Staff,
  ItemCategory.TwoHandedAxe,
  ItemCategory.TwoHandedMace,
  ItemCategory.TwoHandedSword,
  ItemCategory.Warstaff,
]);

function supportsQuality(category?: ItemCategory): boolean {
  if (!category) {
    return false;
  }

  return (
    ARMOUR.has(category) ||
    WEAPON.has(category) ||
    category === ItemCategory.Flask
  );
}

function maxSocketsFor(category?: ItemCategory): number {
  if (!category) {
    return 0;
  }

  if (
    TWO_SOCKET_CATEGORIES.has(category) ||
    WEAPON_TWO_HANDED_MELEE.has(category)
  ) {
    return 2;
  }

  return 1;
}

/**
 * Passos opcionais de acabamento (qualidade, encaixes, catalisadores, unção,
 * profanação e Vaal Orb) mesmo quando o item já está pronto para a build.
 */
export function endgameFinishPlan(item: ParsedItem): EndgameFinishPlan {
  if (item.isCorrupted || item.isMirrored || item.isUnmodifiable) {
    return { locked: true, steps: [] };
  }

  const steps: EndgameFinishStep[] = [];
  const category = item.category;

  if (supportsQuality(category) && (item.quality ?? 0) < MAX_QUALITY) {
    steps.push({ kind: "quality" });
  }

  if (item.augmentSockets) {
    const sockets = item.augmentSockets.augments;
    const hasEmpty = sockets.some((socket) => socket === null);
    const belowMax = sockets.length < maxSocketsFor(category);

    if (hasEmpty || belowMax) {
      steps.push({ kind: "sockets" });
    }
  }

  if (category === ItemCategory.Ring || category === ItemCategory.Amulet) {
    if ((item.quality ?? 0) < MAX_QUALITY) {
      steps.push({ kind: "catalysts" });
    }
  }

  if (category === ItemCategory.Amulet) {
    steps.push({ kind: "anoint" });
  }

  const hasDesecrated = item.newMods.some(
    (mod) => mod.info.type === ModifierType.Desecrated,
  );

  if (item.rarity === ItemRarity.Rare && !hasDesecrated) {
    steps.push({ kind: "desecrate" });
  }

  steps.push({ kind: "vaal", risky: true });

  return { locked: false, steps };
}
