/** Quanto a janela da história conta: o resumo ou tudo. Fica guardado entre uma sessão e outra. */
export type LoreDepth = "quick" | "full";

const STORAGE_KEY = "poe2-addon:lore-depth";

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

export function loadLoreDepth(storage = defaultStorage()): LoreDepth {
  try {
    return storage?.getItem(STORAGE_KEY) === "full" ? "full" : "quick";
  } catch {
    return "quick";
  }
}

export function saveLoreDepth(
  depth: LoreDepth,
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, depth);
  } catch {
    // Sem espaço: a escolha vale só nesta sessão.
  }
}
