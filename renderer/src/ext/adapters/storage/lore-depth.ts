import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/** Quanto a janela da história conta: o resumo ou tudo. Fica guardado entre uma sessão e outra. */
export type LoreDepth = "quick" | "full";

const STORAGE_KEY = storageName("lore-depth");

export function loadLoreDepth(
  storage: KeyStorage | undefined = profileStorage,
): LoreDepth {
  try {
    return JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null") === "full"
      ? "full"
      : "quick";
  } catch {
    return "quick";
  }
}

export function saveLoreDepth(
  depth: LoreDepth,
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(depth));
  } catch {
    // A escolha vale só nesta sessão.
  }
}
