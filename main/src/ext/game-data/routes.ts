import {
  GAME_DATA_APPLY_ROUTE,
  GAME_DATA_CHECK_ROUTE,
  GAME_DATA_ROUTE,
  type GameDataStatus,
} from "../../../../ipc/ext/game-data";
import type { AppNoticeStore } from "../app-notices/store";
import type { Route } from "../http/router";
import {
  savedAddonSettings,
  savedLogConfig,
  type LoadConfig,
} from "../http/saved-config";
import type { InstalledGame } from "./installed-game";
import type { GameDataStore } from "./store";

interface GameDataRoutesDeps {
  gameData: GameDataStore;
  installedGame?: InstalledGame;
  appNotices?: AppNoticeStore;
  loadConfig: LoadConfig;
}

export function gameDataRoutes({
  gameData,
  installedGame,
  appNotices,
  loadConfig,
}: GameDataRoutesDeps): Route[] {
  async function status(): Promise<GameDataStatus> {
    const installed = await installedGame?.read(
      await savedLogConfig(loadConfig),
    );
    return {
      installed: installed ?? null,
      latest: appNotices?.latestGame() ?? null,
      ...gameData.status(),
    };
  }

  return [
    {
      method: "GET",
      path: GAME_DATA_ROUTE,
      handle: async () => {
        // Sem esperar: a tela mostra o que já se sabe e pergunta de novo depois.
        if ((await savedAddonSettings(loadConfig)).autoGameData) {
          void gameData.checkIfDue();
          void appNotices?.checkIfDue();
        }

        return await status();
      },
    },
    {
      method: "POST",
      path: GAME_DATA_CHECK_ROUTE,
      handle: async () => {
        await gameData.check();
        return await status();
      },
    },
    {
      method: "POST",
      path: GAME_DATA_APPLY_ROUTE,
      handle: async () => {
        await gameData.apply();
        return await status();
      },
    },
  ];
}
