export const TOOL_STORAGE_ROUTE = "/ext-api/tool-storage/";
export const TOOL_STORAGE_MAX_BYTES = 2 * 1024 * 1024;
export const TOOL_STORAGE_KEYS = [
  "map-session",
  "upgrade-candidates",
  "craft-recipes",
  "craft-active",
  "exchange-favorites",
  "workshop-selected",
  "workshop-progress",
  "ai-history",
  "crafting-base-filter",
  "loot-filter",
  "craft-log",
  "worn-gear",
  "gem-swaps",
  "accepted-outside-skills",
  "gem-overlay-mode",
  "gem-overlay-skills-anchor",
  "gem-overlay-expanded",
  "item-quality-tab",
  "build-steps",
  "sight-updates",
  "lookup-recent",
  "price-pins",
  "first-steps",
  "followed-notice",
  "charged-items",
  "campaign-taken",
  "campaign-fights",
  "campaign-furthest",
  "endgame",
  "stash-tabs",
  "lore-depth",
  "lore-spoilers",
  "app-notices",
  "game-data",
  "feedback-draft",
  "side-pinned",
] as const;
export type ToolStorageKey = (typeof TOOL_STORAGE_KEYS)[number];

export function isToolStorageKey(value: string): value is ToolStorageKey {
  return TOOL_STORAGE_KEYS.some((key) => key === value);
}
