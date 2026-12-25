import type { GameDataSeen } from "../../core/game-data/notice";
import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

const STORAGE_KEY = storageName("game-data");
/** Avisos antigos não voltam: bastam os últimos. */
const KEEP = 20;

export function loadGameDataSeen(
  storage: KeyStorage | undefined = profileStorage,
): GameDataSeen {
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
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...seen, dismissed: seen.dismissed.slice(-KEEP) }),
    );
  } catch {
    // Segue só com a memória desta sessão.
  }
}
