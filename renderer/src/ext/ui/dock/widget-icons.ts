import type { SkinIconSlug } from "@ipc/ext/skins";
import { skinIconUrl } from "../../core/skins/skins";
import type { IconName } from "../icons/icons";
import { activeSkinId } from "../theme/use-skin";

/** Ícone de cada tipo de widget no menu e nas abas do painel (o nome vai no tooltip). */
export const WIDGET_TYPE_ICONS: Readonly<Record<string, IconName>> = {
  "ext-build-checker": "check",
  "ext-upgrade": "level-up",
  "ext-currency-exchange": "coins",
  "ext-map-session": "chart",
  "ext-endgame-castles": "tower",
  "ext-endgame": "globe",
  "ext-league-mechanics": "flag",
  "ext-mods-by-base": "list",
  "ext-essences": "essence",
  "ext-omens": "omen",
  "ext-augments": "rune",
  "ext-lookup": "info",
  "ext-lore": "book",
  "ext-bases": "armour",
  "ext-campaign": "map",
  "ext-campaign-now": "pin",
  "ext-gems": "gem",
  "ext-gem-steps": "swap",
  "ext-game-search": "filter",
  "ext-stash-guide": "chest",
  "ext-unique-ranking": "crown",
  "ext-loot-filter": "tune",
  "timer": "clock",
  "notepad": "note",
  "image-strip": "image",
  "stash-search": "chest",
  "experience-tracker": "trend-up",
  "library": "book",
};

/** Arte pintada de cada tipo. Quando existe, aparece no lugar do ícone de fonte acima. */
const WIDGET_TYPE_ART: Record<string, SkinIconSlug> = {
  "ext-build-checker": "build-checker",
  "ext-loot-filter": "loot-filter",
  "ext-upgrade": "upgrade",
  // Não é janela: é um dos lados do Verificador, que usa a mesma arte por skin.
  "ext-impact": "impact",
  "ext-currency-exchange": "currency-exchange",
  "ext-map-session": "map-session",
  "ext-endgame-castles": "endgame-castles",
  "ext-endgame": "endgame",
  "ext-league-mechanics": "league-mechanics",
  "ext-mods-by-base": "mods-by-base",
  "ext-essences": "essences",
  "ext-omens": "omens",
  "ext-augments": "augments",
  "ext-lookup": "lookup",
  "ext-lore": "lore",
  "ext-bases": "bases",
  "ext-campaign": "campaign",
  "ext-campaign-now": "campaign-now",
  "ext-gems": "gems",
  "ext-gem-steps": "gem-steps",
  "ext-game-search": "game-search",
  "ext-stash-guide": "stash-guide",
  "ext-unique-ranking": "unique-ranking",
  "timer": "timer",
  "notepad": "notepad",
  "image-strip": "image-strip",
  "stash-search": "stash-search",
  "settings": "settings",
  "item-search": "item-search",
  "experience-tracker": "experience-tracker",
  "library": "library",
};

/** Arte do tipo na skin ativa. Lida num template ou `computed`, acompanha a troca de skin. */
export function widgetImage(type: string): string | undefined {
  const art = WIDGET_TYPE_ART[type];
  return art && skinIconUrl(activeSkinId.value, art);
}

/**
 * Títulos que o EE2 grava ao criar o widget. Igual a um destes, é só o padrão: o menu mostra
 * a arte do tipo no lugar do texto. Outro título foi escolha do usuário e fica.
 */
export const DEFAULT_SAVED_TITLES: Record<string, readonly string[]> = {
  "experience-tracker": ["XP"],
  "notepad": ["Notepad"],
  "image-strip": ["Cheat sheets"],
  "stash-search": ["Map rolling", "Dump sorting"],
};

export const isDefaultTitle = (type: string, title: string): boolean =>
  !!DEFAULT_SAVED_TITLES[type]?.includes(title);

/**
 * Ícone que o EE2 grava no título ao criar o widget (`{icon=fa-cog}`). Igual a este, ele é
 * só o padrão e a arte pintada entra no lugar; outro ícone foi escolha do usuário e fica.
 */
export const DEFAULT_SAVED_ICONS: Record<string, string> = {
  "settings": "fa-cog",
  "item-search": "fa-search",
  "library": "fa-book",
};
