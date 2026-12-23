import type { GameDataSeen } from "../../core/game-data/notice";

const STORAGE_KEY = "poe2-addon:game-data";
/** Avisos antigos não voltam: bastam os últimos. */
const KEEP = 20;

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

export function loadGameDataSeen(storage = defaultStorage()): GameDataSeen {
  try {
    const raw = JSON.parse(
      storage?.getItem(STORAGE_KEY) ?? "{}",
    ) as Partial<GameDataSeen>;
    return {
      builtAt: typeof raw.builtAt === "string" ? raw.builtAt : "",
      dismissed: Array.isArray(raw.dismissed)
        ? raw.dismissed.filter((key) => typeof key === "string")
        : [],
    };
  } catch {
    return { builtAt: "", dismissed: [] };
  }
}

export function saveGameDataSeen(
  seen: GameDataSeen,
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...seen, dismissed: seen.dismissed.slice(-KEEP) }),
    );
  } catch {
    // Cota cheia: segue só com a memória desta sessão.
  }
}
