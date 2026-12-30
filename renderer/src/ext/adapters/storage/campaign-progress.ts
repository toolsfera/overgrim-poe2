import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/** Recompensas da campanha marcadas como pegas, por personagem. */
export type TakenRewards = Record<string, string[]>;

const STORAGE_KEY = storageName("campaign-taken");

/** Lê o que está guardado, ignorando o que não tiver o formato certo. */
export function loadTakenRewards(
  storage: KeyStorage | undefined = profileStorage,
): TakenRewards {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return {};
    }

    const out: TakenRewards = {};

    for (const [char, keys] of Object.entries(raw)) {
      if (Array.isArray(keys)) {
        out[char] = keys.filter(
          (key): key is string => typeof key === "string",
        );
      }
    }

    return out;
  } catch {
    return {};
  }
}

export function saveTakenRewards(
  taken: TakenRewards,
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(taken));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
