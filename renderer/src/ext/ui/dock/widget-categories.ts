/** Categorias do menu de widgets, na ordem em que aparecem. */
export const WIDGET_CATEGORIES = [
  "build",
  "crafting",
  "market",
  "search",
  "campaign",
  "endgame",
  "tools",
  "pinned",
] as const;
export type WidgetCategory = (typeof WIDGET_CATEGORIES)[number];

const CATEGORY_OF: Record<string, WidgetCategory> = {
  "ext-build-checker": "build",
  "ext-upgrade": "build",
  "ext-currency-exchange": "market",
  "ext-map-session": "endgame",
  "ext-endgame-castles": "endgame",
  "ext-endgame": "endgame",
  "ext-league-mechanics": "endgame",
  "ext-loot-filter": "tools",
  "ext-gems": "build",
  "ext-bases": "build",
  "ext-gem-steps": "pinned",
  "experience-tracker": "pinned",
  "ext-mods-by-base": "build",
  "ext-essences": "crafting",
  "ext-omens": "crafting",
  "ext-augments": "crafting",
  "ext-unique-ranking": "market",
  "item-search": "market",
  "library": "market",
  "ext-lookup": "search",
  "ext-game-search": "search",
  "ext-stash-guide": "search",
  "stash-search": "search",
  "ext-campaign": "campaign",
  "ext-campaign-now": "campaign",
  "ext-lore": "campaign",
};

/** Tipo sem categoria conhecida (os do upstream que vierem depois) cai em ferramentas. */
export function widgetCategory(wmType: string): WidgetCategory {
  return CATEGORY_OF[wmType] ?? "tools";
}

/** Janelas que se leem em sequência: a da esquerda fica sempre logo depois da outra. */
const FOLLOWS: Record<string, string> = {
  "ext-mods-by-base": "ext-bases",
  "ext-augments": "ext-essences",
  "ext-omens": "ext-augments",
  "ext-league-mechanics": "ext-endgame",
  "ext-stash-guide": "ext-game-search",
};

function keepSequences<T>(items: T[], typeOf: (item: T) => string): T[] {
  const sorted = [...items];

  for (const [type, before] of Object.entries(FOLLOWS)) {
    const from = sorted.findIndex((item) => typeOf(item) === type);

    if (from < 0 || !sorted.some((item) => typeOf(item) === before)) {
      continue;
    }

    const [moved] = sorted.splice(from, 1);
    const index = sorted.findIndex((item) => typeOf(item) === before);
    sorted.splice(index + 1, 0, moved);
  }

  return sorted;
}

/** Agrupa na ordem das categorias, mantendo a ordem de dentro; grupos vazios somem. */
export function groupByCategory<T>(
  items: readonly T[],
  typeOf: (item: T) => string,
  categoryOf: (item: T) => WidgetCategory = (item) =>
    widgetCategory(typeOf(item)),
): Array<{ category: WidgetCategory; items: T[] }> {
  return WIDGET_CATEGORIES.map((category) => ({
    category,
    items: keepSequences(
      items.filter((item) => categoryOf(item) === category),
      typeOf,
    ),
  })).filter((group) => group.items.length > 0);
}
