import type { EquipmentSlot, SnapshotItem } from "../build-checker/types";

/** O nome de cada lugar do corpo no PoB. */
export const POB_SLOT: Readonly<Record<EquipmentSlot, string>> = {
  weapon1: "Weapon 1",
  weapon2: "Weapon 2",
  helmet: "Helmet",
  body: "Body Armour",
  gloves: "Gloves",
  boots: "Boots",
  amulet: "Amulet",
  ring1: "Ring 1",
  ring2: "Ring 2",
  belt: "Belt",
};

/** "44 to maximum Mana" → "+44 to maximum Mana": sem o sinal o PoB não lê a linha. "16 to 21" é faixa. */
const signed = (line: string) => line.replace(/^(?=\d[\d.]*%? to \D)/, "+");

/** A peça como o PoB guarda no arquivo da build; `null` sem a base, que ele precisa conhecer. */
export function pobItemText(item: Omit<SnapshotItem, "slot">): string | null {
  const { rarity = "normal", baseType, implicits = [], mods = [] } = item;

  if (!baseType) {
    return null;
  }

  // Raro e único têm o nome numa linha e a base na outra; nos demais a linha é a base.
  const named = rarity === "rare" || rarity === "unique";
  return [
    `Rarity: ${rarity.toUpperCase()}`,
    ...(named ? [item.name || "Item"] : []),
    baseType,
    ...(item.itemLevel ? [`Item Level: ${item.itemLevel}`] : []),
    `Quality: ${item.quality ?? 0}`,
    `Implicits: ${implicits.length}`,
    ...[...implicits, ...mods].map(signed),
    ...(item.corrupted ? ["Corrupted"] : []),
  ].join("\n");
}
