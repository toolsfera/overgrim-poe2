/**
 * Contrato compartilhado de skins entre main e renderer (código puro, sem dependências).
 */
export const SKIN_IDS = [
  "overgrim",
  "forja-wraeclast",
  "templo-vaal",
  "fenda-abismo",
  "catedral-templaria",
  "alquimista-arcano",
  "tatico-sombrio",
  "necromante-sangue",
  "cristal-glacial",
  "forja-lava",
  "sem-marca",
] as const;

export type SkinId = (typeof SKIN_IDS)[number];

export const DEFAULT_SKIN_ID: SkinId = "overgrim";

export const SKIN_BANNER_SLUGS = [
  "augments",
  "bases",
  "build-checker",
  "campaign",
  "currency-exchange",
  "endgame-castles",
  "essences",
  "game-search",
  "gems",
  "item-quality",
  "lookup",
  "loot-filter",
  "lore",
  "map-session",
  "mods-by-base",
  "omens",
  "unique-ranking",
  "upgrade",
] as const;

export type SkinBannerSlug = (typeof SKIN_BANNER_SLUGS)[number];

/** Um arquivo por ícone em `skins/<skin>/icons`: os mesmos objetos no material de cada skin. */
export const SKIN_ICON_SLUGS = [
  "augments",
  "bases",
  "build-checker",
  "campaign",
  "campaign-now",
  "craft-log",
  "currency-exchange",
  "endgame",
  "endgame-castles",
  "essences",
  "experience-tracker",
  "game-search",
  "gem-steps",
  "gems",
  "hud-switch",
  "hud-move",
  "image-strip",
  "impact",
  "item-search",
  "league-mechanics",
  "library",
  "lookup",
  "loot-filter",
  "lore",
  "map-session",
  "mods-by-base",
  "notepad",
  "omens",
  "settings",
  "stash-guide",
  "stash-search",
  "timer",
  "unique-ranking",
  "upgrade",
] as const;

export type SkinIconSlug = (typeof SKIN_ICON_SLUGS)[number];

export const SKIN_MEME_SLUGS = [
  "trash",
  "perfect",
  "almost-perfect",
  "bricked",
  "rip-map",
  "empty",
] as const;

export type SkinMemeSlug = (typeof SKIN_MEME_SLUGS)[number];

const SKIN_ID_SET = new Set<string>(SKIN_IDS);

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === "string" && SKIN_ID_SET.has(value);
}
