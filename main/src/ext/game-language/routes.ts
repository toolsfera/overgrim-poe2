import {
  GAME_FILES_ROUTE,
  type GameFilesResponse,
} from "../../../../ipc/ext/game-language";
import type { Route } from "../http/router";
import type { LoadConfig } from "../http/saved-config";
import { hasClientLog, readGameLanguage } from "./read";

export function gameLanguageRoutes(
  loadConfig: LoadConfig,
  documentsDir: () => string,
): Route[] {
  return [
    {
      method: "GET",
      path: GAME_FILES_ROUTE,
      handle: async () => {
        const { gameConfig, clientLog } = JSON.parse(
          (await loadConfig()) ?? "{}",
        ) as { gameConfig?: unknown; clientLog?: unknown };
        return {
          ...(await readGameLanguage(gameConfig, documentsDir())),
          logFound: await hasClientLog(clientLog),
        } satisfies GameFilesResponse;
      },
    },
  ];
}
