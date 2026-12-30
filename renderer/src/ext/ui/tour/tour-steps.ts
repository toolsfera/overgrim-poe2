import { MENU_SELECTOR } from "../dock/beside-menu";
import type { IconName } from "../icons/icons";

/** Na ordem da paginação. */
export const TOUR_CHAPTERS = [
  "start",
  "build",
  "crafting",
  "market",
  "search",
  "campaign",
  "endgame",
  "tools",
  "screen",
] as const;

export interface TourStep {
  /** Também a chave do texto, em `tour.step.<id>`. */
  id: string;
  chapter: (typeof TOUR_CHAPTERS)[number];
  /** O que fica aceso; sem isto, o cartão aparece no meio da tela. */
  target?: string;
  /** Janela que o passo abre para mostrar; volta como estava ao sair dele. */
  opens?: string;
  /** Na paginação: a arte deste tipo de janela (a de `opens`, se houver) ou um ícone. */
  art?: string;
  icon?: IconName;
  /** Conteúdo de mentira, só durante o passo: quem acabou de instalar não tem o que ver. */
  sample?: "still" | "moving";
  /** Entra no tour curto, o que abre sozinho; as outras só no completo. */
  core?: true;
  /** Só aparece para quem tem esta tecla definida. */
  needs?: "craft";
}

/** O que cada janela do menu tem no `data-tour`. */
export const inMenu = (name: string) =>
  `${MENU_SELECTOR} [data-tour="${name}"]`;

/** Uma etapa por janela, na ordem do menu. O passo cujo alvo não está na tela é pulado. */
export const TOUR_STEPS: readonly TourStep[] = [
  { id: "welcome", chapter: "start", icon: "flag", core: true },
  {
    id: "menu",
    chapter: "start",
    icon: "list",
    target: MENU_SELECTOR,
    core: true,
  },
  { id: "price", chapter: "start", icon: "tag", core: true },
  { id: "checker", chapter: "build", opens: "ext-build-checker", core: true },
  { id: "gems", chapter: "build", opens: "ext-gems" },
  { id: "workshop", chapter: "build", opens: "ext-upgrade" },
  { id: "bases", chapter: "build", opens: "ext-bases" },
  { id: "mods", chapter: "build", opens: "ext-mods-by-base" },
  { id: "essences", chapter: "crafting", opens: "ext-essences" },
  { id: "augments", chapter: "crafting", opens: "ext-augments" },
  { id: "omens", chapter: "crafting", opens: "ext-omens" },
  { id: "craft_log", chapter: "crafting", icon: "swap", needs: "craft" },
  {
    id: "quick_price",
    chapter: "market",
    art: "item-search",
    target: inMenu("item-search"),
  },
  { id: "exchange", chapter: "market", opens: "ext-currency-exchange" },
  { id: "uniques", chapter: "market", opens: "ext-unique-ranking" },
  { id: "lookup", chapter: "search", opens: "ext-lookup" },
  { id: "game_search", chapter: "search", opens: "ext-game-search" },
  { id: "stash_guide", chapter: "search", opens: "ext-stash-guide" },
  {
    id: "stash",
    chapter: "search",
    art: "stash-search",
    target: inMenu("stash-search"),
  },
  { id: "campaign", chapter: "campaign", opens: "ext-campaign" },
  { id: "lore", chapter: "campaign", opens: "ext-lore" },
  { id: "endgame", chapter: "endgame", opens: "ext-endgame" },
  { id: "league", chapter: "endgame", opens: "ext-league-mechanics" },
  { id: "castles", chapter: "endgame", opens: "ext-endgame-castles" },
  { id: "maps", chapter: "endgame", opens: "ext-map-session" },
  { id: "filter", chapter: "tools", opens: "ext-loot-filter", core: true },
  { id: "fixed", chapter: "screen", icon: "eye", sample: "still", core: true },
  {
    id: "hud",
    chapter: "screen",
    icon: "move",
    target: ".ext-hud",
    sample: "moving",
  },
  { id: "add", chapter: "screen", icon: "plus", target: inMenu("add") },
  {
    id: "organize",
    chapter: "screen",
    icon: "windows",
    target: inMenu("organize"),
  },
  {
    id: "settings",
    chapter: "screen",
    icon: "settings",
    target: inMenu("settings"),
  },
  {
    id: "done",
    chapter: "screen",
    icon: "check",
    target: inMenu("help"),
    core: true,
  },
];
