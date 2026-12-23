/** Recompensas da campanha marcadas como pegas, por personagem. */
export type TakenRewards = Record<string, string[]>;

const STORAGE_KEY = "poe2-addon:campaign-taken";

/** O localStorage da janela do overlay; fora do navegador (testes do EE2) não há. */
function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

/** Lê o que está guardado no localStorage do overlay, ignorando o que não tiver o formato certo. */
export function loadTakenRewards(storage = defaultStorage()): TakenRewards {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: TakenRewards = {};
    for (const [char, keys] of Object.entries(raw)) {
      if (Array.isArray(keys)) {
        out[char] = keys.filter((k): k is string => typeof k === "string");
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveTakenRewards(
  taken: TakenRewards,
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(taken));
  } catch {
    // Cota cheia: segue só com a memória desta sessão.
  }
}
