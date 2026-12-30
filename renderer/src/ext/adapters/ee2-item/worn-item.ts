import { ItemRarity, parseClipboard, type ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import type {
  CharacterSnapshot,
  EquipmentSlot,
  SnapshotItem,
} from "../../core/build-checker/types";
import { equipSlots, itemSlot, needsBothHands } from "./item-slot";

const RARITY: Partial<Record<ItemRarity, SnapshotItem["rarity"]>> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
  [ItemRarity.Unique]: "unique",
};
const IMPLICIT = new Set<ModifierType>([
  ModifierType.Implicit,
  ModifierType.Enchant,
]);

/** Ref em inglês com o valor no lugar do `#`: o mesmo formato das linhas do PoB. */
function statLine(ref: string, value: number | undefined): string {
  if (value === undefined) {
    return ref;
  }

  return ref.replace(/\+?#/g, (hash) =>
    hash.startsWith("+") && value >= 0 ? `+${value}` : String(value),
  );
}

function linesOf(item: ParsedItem, implicit: boolean): string[] {
  return item.newMods
    .filter(
      ({ info }) =>
        info.type !== ModifierType.Pseudo &&
        IMPLICIT.has(info.type) === implicit,
    )
    .flatMap((mod) =>
      mod.stats.map((stat) => statLine(stat.stat.ref, stat.roll?.value)),
    );
}

export interface WornPiece {
  item: Omit<SnapshotItem, "slot">;
  label: string;
  slots: EquipmentSlot[];
  clearsOffhand: boolean;
}

/** A peça copiada no jogo como o verificador a guarda, e onde ela pode entrar. */
export function wornPiece(
  item: ParsedItem,
  character: Pick<CharacterSnapshot, "items">,
): WornPiece | null {
  const rarity = RARITY[item.rarity!];

  if (!rarity || item.isUnidentified || !itemSlot(item)) {
    return null;
  }

  const { info } = item;
  const label =
    "name" in item && typeof item.name === "string" ? item.name : info.name;
  return {
    label,
    slots: equipSlots(item.category, character),
    clearsOffhand: needsBothHands(item.category, character),
    item: {
      rarity,
      name:
        rarity === "unique"
          ? info.refName
          : rarity === "rare"
            ? label
            : undefined,
      baseType: info.unique?.base ?? info.refName,
      requiredLevel: item.requires?.level,
      itemLevel: item.itemLevel,
      quality: item.quality,
      energyShield: item.armourES,
      spirit: item.weaponSPIRIT,
      implicits: linesOf(item, true),
      mods: linesOf(item, false),
    },
  };
}

export function wornPieceFromText(
  text: string,
  character: Pick<CharacterSnapshot, "items">,
): WornPiece | null {
  return parseClipboard(text)
    .map((item) => wornPiece(item, character))
    .unwrapOr(null);
}
