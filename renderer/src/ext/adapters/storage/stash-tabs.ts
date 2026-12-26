import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

const STORAGE_KEY = storageName("stash-tabs");

/** As abas do baú que a pessoa marcou como compradas. Valem para a conta inteira. */
export function loadOwnedTabs(
  storage: KeyStorage | undefined = profileStorage,
): string[] {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveOwnedTabs(
  owned: readonly string[],
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(owned));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
