import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  GAME_DATA_APPLY_ROUTE,
  GAME_DATA_CHECK_ROUTE,
  GAME_DATA_ROUTE,
  type GameDataStatus,
} from "@ipc/ext/game-data";

const ask =
  (route: string, method: "GET" | "POST") =>
  /** `null` fora do app (vitrine) ou com o processo principal antigo. */
  async (): Promise<GameDataStatus | null> => {
    try {
      const response = await fetch(route, {
        method,
        headers: { [EXT_CLIENT_HEADER]: "1" },
      });
      return response.ok ? ((await response.json()) as GameDataStatus) : null;
    } catch {
      return null;
    }
  };

export const fetchGameData = ask(GAME_DATA_ROUTE, "GET");
export const checkGameData = ask(GAME_DATA_CHECK_ROUTE, "POST");
export const applyGameData = ask(GAME_DATA_APPLY_ROUTE, "POST");
