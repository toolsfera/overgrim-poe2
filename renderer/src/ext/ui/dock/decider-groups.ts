import { isDockableType } from "./dock-store";

/** Grupos exibidos na barra inferior, na ordem fixa. */
export const DECIDER_GROUPS = [
  "quick_trade",
  "craft_notes",
  "session",
] as const;
export type DeciderGroup = (typeof DECIDER_GROUPS)[number];

/** Tipos que não entram na coluna lateral do overlay V3. */
const NON_SIDE_TYPES: ReadonlySet<string> = new Set([
  "menu",
  "settings",
  "price-check",
  "item-check",
  "delve-grid",
  "ext-gem-steps",
  "experience-tracker",
]);

const GROUP_OF: Readonly<Record<string, DeciderGroup>> = {
  "item-search": "quick_trade",
  "stash-search": "quick_trade",
  "library": "craft_notes",
  "ext-craft-log": "craft_notes",
  "ext-crafting-bench": "craft_notes",
  "notepad": "craft_notes",
  "image-strip": "craft_notes",
  "ext-campaign-now": "session",
  "timer": "session",
};

/** Widgets de apoio que vão para a coluna lateral e para a barra inferior. */
export function isSideWidgetType(wmType: string): boolean {
  return !isDockableType(wmType) && !NON_SIDE_TYPES.has(wmType);
}

/** Grupo do widget dentro da barra inferior; desconhecidos caem em craft e notas. */
export function deciderGroup(wmType: string): DeciderGroup {
  return GROUP_OF[wmType] ?? "craft_notes";
}

/** Agrupa os widgets na ordem dos grupos da barra inferior; grupos vazios somem. */
export function groupForDecider<T>(
  items: readonly T[],
  typeOf: (item: T) => string,
): Array<{ group: DeciderGroup; items: T[] }> {
  return DECIDER_GROUPS.map((group) => ({
    group,
    items: items.filter((item) => deciderGroup(typeOf(item)) === group),
  })).filter((entry) => entry.items.length > 0);
}
