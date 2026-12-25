import { useExtI18n } from "../i18n";

/** Classes de item com nome traduzido em `crafting.mods.classes`. */
export const CLASS_IDS: ReadonlySet<string> = new Set([
  "Amulet",
  "Belt",
  "Body Armour",
  "Boots",
  "Bow",
  "Charm",
  "Claw",
  "Crossbow",
  "Dagger",
  "Fishing Rod",
  "Flail",
  "Flask",
  "Focus",
  "Gloves",
  "Helmet",
  "Jewel",
  "One Hand Axe",
  "One Hand Mace",
  "One Hand Sword",
  "Prospero's Coin",
  "Quiver",
  "Ring",
  "Sceptre",
  "Shield",
  "Spear",
  "Staff",
  "Talisman",
  "Transcendent Limb",
  "Trap",
  "Two Hand Axe",
  "Two Hand Mace",
  "Two Hand Sword",
  "Wand",
]);

/** Nome da classe de item no idioma da interface; classe nova fica em inglês. */
export function useItemClassName(): (id: string) => string {
  const { t } = useExtI18n();
  return (id) => (CLASS_IDS.has(id) ? t(`crafting.mods.classes.${id}`) : id);
}
