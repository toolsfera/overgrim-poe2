import { useExtI18n } from "../i18n";

/** Tags com nome traduzido em `reference.gems.tag`; as outras ficam em inglês. */
const TAG_IDS = new Set([
  "AoE",
  "Attack",
  "Aura",
  "Chaos",
  "Channelling",
  "Cold",
  "Companion",
  "Curse",
  "Duration",
  "Fire",
  "Grenade",
  "Herald",
  "Lightning",
  "Mark",
  "Melee",
  "Minion",
  "Persistent",
  "Physical",
  "Projectile",
  "Spell",
  "Totem",
  "Trap",
  "Undead",
  "Warcry",
]);

/** Nome da tag da gema no idioma da interface; tag sem tradução fica como na gema. */
export function useGemTagName(): (tag: string) => string {
  const { t } = useExtI18n();
  return (tag) => (TAG_IDS.has(tag) ? t(`reference.gems.tag.${tag}`) : tag);
}
