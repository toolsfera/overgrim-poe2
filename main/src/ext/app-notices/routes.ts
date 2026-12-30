import { APP_NOTICES_ROUTE } from "../../../../ipc/ext/app-notices";
import type { Route } from "../http/router";
import { savedAddonSettings, type LoadConfig } from "../http/saved-config";
import type { AppNoticeStore } from "./store";

export function appNoticeRoutes(
  notices: AppNoticeStore,
  loadConfig: LoadConfig,
): Route[] {
  return [
    {
      method: "GET",
      path: APP_NOTICES_ROUTE,
      handle: async () => {
        // Mesma chave dos dados do jogo: quem desligou não quer pedido sozinho para o GitHub.
        if ((await savedAddonSettings(loadConfig)).autoGameData) {
          await notices.checkIfDue();
        }

        return notices.current();
      },
    },
  ];
}
