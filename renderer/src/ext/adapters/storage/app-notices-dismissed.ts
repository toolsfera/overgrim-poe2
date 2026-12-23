const STORAGE_KEY = "poe2-addon:app-notices";
/** Avisos antigos não voltam: bastam os últimos. */
const KEEP = 30;

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

export function loadDismissedNotices(storage = defaultStorage()): string[] {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveDismissedNotices(
  ids: string[],
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-KEEP)));
  } catch {
    // Cota cheia: segue só com a memória desta sessão.
  }
}
