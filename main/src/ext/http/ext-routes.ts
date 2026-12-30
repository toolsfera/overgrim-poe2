import type { Server } from "http";
import type { DiskUsage } from "../../../../ipc/ext/disk-usage";
import type { TradeHost } from "../../../../ipc/ext/trade-login";
import { aiCommandRoutes } from "../ai-command/routes";
import type { SpawnFn } from "../ai-command/run-command";
import { appNoticeRoutes } from "../app-notices/routes";
import type { AppNoticeStore } from "../app-notices/store";
import {
  buildFilesRoutes,
  type BuildFilesRoutesDeps,
} from "../build-files/routes";
import type { LocalFunction } from "../dev/local-function";
import { diskUsageRoutes } from "../disk-usage/routes";
import type { Feedback } from "../feedback/feedback";
import { feedbackRoutes } from "../feedback/routes";
import type { InstalledGame } from "../game-data/installed-game";
import { gameDataRoutes } from "../game-data/routes";
import type { GameDataStore } from "../game-data/store";
import { gameLanguageRoutes } from "../game-language/routes";
import {
  lootFilterRoutes,
  type LootFilterRoutesDeps,
} from "../loot-filter/routes";
import { pobAppRoutes } from "../pob-app/routes";
import type { PobEngine } from "../pob-engine/engine";
import { pobEngineRoutes } from "../pob-engine/routes";
import { tradeLoginRoutes } from "../trade-login/routes";
import { serveRoutes, type Route } from "./router";
import type { ToolStorage } from "./tool-storage";
import { toolStorageRoutes } from "./tool-storage-routes";

/** O que falta aqui não ganha rota: a tela recebe 404 e segue sem o recurso. */
export interface ExtRoutesDeps
  extends Omit<BuildFilesRoutesDeps, "pobEngine">, LootFilterRoutesDeps {
  devServerUrl?: string;
  localFunction?: LocalFunction;
  spawn?: SpawnFn;
  toolStorage?: ToolStorage;
  /** Dados do jogo que o app troca sem reinstalar, e a versão instalada pelo log. */
  gameData?: GameDataStore;
  installedGame?: InstalledGame;
  /** Bug, sugestão e elogio, e os erros da tela para o log. */
  feedback?: Feedback;
  /** Avisos do dono do projeto. */
  appNotices?: AppNoticeStore;
  /** Quanto o app ocupa no disco. */
  diskUsage?: () => Promise<DiskUsage>;
  /** Motor de cálculo do PoB instalado, num processo à parte. */
  pobEngine?: Pick<PobEngine, "ask" | "importCharacter">;
  /** Abre a página oficial de login do trade; termina quando a janela fecha. */
  openTradeLogin?: (host: TradeHost) => Promise<void>;
}

/** Monta as rotas do addon. Rota nova entra no `routes.ts` do assunto dela. */
export function addExtRoutes(server: Server, deps: ExtRoutesDeps): void {
  const { loadConfig, documentsDir } = deps;
  const routes: Route[] = [
    ...aiCommandRoutes(loadConfig, deps.spawn),
    ...buildFilesRoutes(deps),
    ...gameLanguageRoutes(loadConfig, documentsDir),
    ...lootFilterRoutes(deps),
    ...pobAppRoutes(loadConfig, deps.localFunction),
  ];

  if (deps.toolStorage) {
    routes.push(...toolStorageRoutes(deps.toolStorage));
  }

  if (deps.openTradeLogin) {
    routes.push(...tradeLoginRoutes(deps.openTradeLogin));
  }

  if (deps.gameData) {
    routes.push(...gameDataRoutes({ ...deps, gameData: deps.gameData }));
  }

  if (deps.appNotices) {
    routes.push(...appNoticeRoutes(deps.appNotices, loadConfig));
  }

  if (deps.diskUsage) {
    routes.push(...diskUsageRoutes(deps.diskUsage));
  }

  if (deps.feedback) {
    routes.push(...feedbackRoutes(deps.feedback, loadConfig));
  }

  if (deps.pobEngine) {
    routes.push(...pobEngineRoutes(deps.pobEngine, loadConfig));
  }

  serveRoutes(server, routes, deps.devServerUrl);
}
