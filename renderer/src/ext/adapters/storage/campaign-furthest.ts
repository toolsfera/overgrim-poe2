import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/** Área mais adiantada da campanha em que cada personagem já entrou (para a história sem spoiler). */
export type FurthestAreas = Record<string, string>;

const STORAGE_KEY = storageName("campaign-furthest");

export function loadFurthestAreas(
  storage: KeyStorage | undefined = profileStorage,
): FurthestAreas {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return {};
    }

    const out: FurthestAreas = {};

    for (const [char, area] of Object.entries(raw)) {
      if (typeof area === "string") {
        out[char] = area;
      }
    }

    return out;
  } catch {
    return {};
  }
}

export function saveFurthestAreas(
  furthest: FurthestAreas,
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(furthest));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
