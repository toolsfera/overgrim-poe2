import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

const STORAGE_KEY = storageName("app-notices");
/** Avisos antigos não voltam: bastam os últimos. */
const KEEP = 30;

export function loadDismissedNotices(
  storage: KeyStorage | undefined = profileStorage,
): string[] {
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
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-KEEP)));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
