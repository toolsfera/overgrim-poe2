import { WebSocketServer, type WebSocket } from "ws";
import { type AddressInfo } from "net";
import { createServer, type IncomingMessage, type ServerResponse } from "http";
import { EventEmitter } from "events";
import * as fs from "fs";
import * as path from "path";
import { app, shell } from "electron"; // [ext] shell: lixeira das builds
import { IpcEvent, IpcEventPayload, HostState } from "../../ipc/types";
import { ConfigStore } from "./host-files/ConfigStore";
import { addFileUploadRoutes } from "./host-files/file-uploads";
import type { AppUpdater } from "./AppUpdater";
import type { Logger } from "./RemoteLogger";
// [ext] rotas HTTP do addon (/ext-api/)
import { addExtRoutes } from "./ext/http/ext-routes";
import { ToolStorage } from "./ext/http/tool-storage";
import { devProfileDir } from "./ext/user-data";
import originalFs from "original-fs"; // [ext]
import { measureDiskUsage } from "./ext/disk-usage/disk-usage"; // [ext]
import { APP_UPDATER_FOLDER } from "../../ipc/ext/brand"; // [ext]
import { appOrigins, isFromAppPage } from "./ext/http/request-guard"; // [ext]
import { PobEngine } from "./ext/pob-engine/engine"; // [ext]
import { CharacterImports } from "./ext/pob-engine/character-import"; // [ext]
import { openTradeLogin } from "./ext/trade-login/trade-login"; // [ext]
import { GameDataStore } from "./ext/game-data/store"; // [ext]
import { InstalledGame } from "./ext/game-data/installed-game"; // [ext]
import { AppNoticeStore } from "./ext/app-notices/store"; // [ext]
import { Feedback } from "./ext/feedback/feedback"; // [ext]
import type { LogFiles } from "./ext/feedback/log-files"; // [ext]
import { FEEDBACK_URL } from "../../ipc/ext/feedback"; // [ext]
import { APP_NOTICES_URL, GAME_DATA_URL } from "../../ipc/ext/brand"; // [ext]
import { localFunction } from "./ext/dev/local-function"; // [ext]

export const server = createServer();
const websocketServer = new WebSocketServer({ noServer: true });
let lastActiveClient: WebSocket;

// [ext] Em dev a interface vem do Vite, com os dados do repositório: nada para baixar.
const inDev = !!process.env.VITE_DEV_SERVER_URL;
const gameData = new GameDataStore({
  dir: path.join(app.getPath("userData"), "apt-data", "game-data"),
  bundledDir: inDev
    ? path.resolve(__dirname, "../../renderer/public/ext-data")
    : path.join(__dirname, "ext-data"),
  baseUrl: inDev ? null : GAME_DATA_URL,
  fetch: globalThis.fetch,
});
// [ext] avisos que o dono do projeto escreve no painel do site
const appNotices = new AppNoticeStore({
  url: inDev ? null : APP_NOTICES_URL,
  version: app.getVersion(),
  fetch: globalThis.fetch,
});

addFileUploadRoutes(server, refuseOutsider);

if (!process.env.VITE_DEV_SERVER_URL) {
  server.addListener("request", (req, res) => {
    if (
      req.url?.startsWith("/config") ||
      req.url?.startsWith("/uploads") ||
      req.url?.startsWith("/proxy") ||
      req.url?.startsWith("/ext-api/") // [ext]
    )
      return;

    // [ext] Só o caminho conta (sem "?mode=settings" etc.), nada fora da pasta do app,
    // e arquivo que não existe responde 404 em vez de deixar o pedido pendurado.
    let pathname: string;
    try {
      pathname = decodeURIComponent(
        new URL(req.url ?? "/", "http://localhost").pathname,
      );
    } catch {
      res.statusCode = 400;
      res.end();
      return;
    }
    const filePath = pathname === "/" ? "/index.html" : pathname;
    const root = path.resolve(__dirname);
    const fullPath = path.resolve(root, `.${filePath}`);
    if (fullPath !== root && !fullPath.startsWith(root + path.sep)) {
      res.statusCode = 404;
      res.end();
      return;
    }
    switch (path.extname(filePath)) {
      case ".html":
        res.setHeader("content-type", "text/html");
        break;
      case ".js":
        res.setHeader("content-type", "text/javascript");
        break;
      case ".json":
        res.setHeader("content-type", "application/json");
        break;
      case ".svg":
        res.setHeader("content-type", "image/svg+xml");
        break;
    }

    // [ext] dado do jogo baixado depois da instalação
    fs.createReadStream(gameData.resolve(pathname) ?? fullPath)
      .on("error", () => {
        if (!res.headersSent) {
          res.statusCode = 404;
          res.removeHeader("content-type");
        }
        res.end();
      })
      .pipe(res);
  });
}

const evBus = new EventEmitter();

export function onEventAnyClient<Name extends IpcEvent["name"]>(
  name: Name,
  cb: (payload: IpcEventPayload<Name>) => void,
) {
  evBus.on(name, cb);
}

export function sendEventTo(
  target: "last-active" | "any" | "broadcast",
  event: IpcEvent,
) {
  const msg = JSON.stringify(event);
  if (target === "broadcast") {
    for (const client of websocketServer.clients) {
      client.send(msg);
    }
  } else {
    lastActiveClient.send(msg);
  }
}

export interface ServerEvents {
  onEventAnyClient: typeof onEventAnyClient;
  sendEventTo: typeof sendEventTo;
}
export const eventPipe = {
  onEventAnyClient,
  sendEventTo,
};

/** [ext] Os endereços de onde a interface do app é servida. */
function ownOrigins(): Set<string> {
  const { address, port } = server.address() as AddressInfo;
  return appOrigins(port, process.env.VITE_DEV_SERVER_URL, address);
}
/** [ext] Só a página do próprio app usa o servidor; o resto é recusado. */
export function refuseOutsider(
  req: IncomingMessage,
  res: ServerResponse,
): boolean {
  if (isFromAppPage(req, ownOrigins())) return false;
  res.statusCode = 403;
  res.end();
  return true;
}

server.on("upgrade", (req, socket, head) => {
  // [ext] o navegador sempre manda o Origin num WebSocket
  if (
    req.url !== "/events" ||
    !isFromAppPage(req, ownOrigins(), { needsOrigin: true })
  ) {
    return req.destroy();
  }
  websocketServer.handleUpgrade(req, socket, head, (ws) => {
    websocketServer.emit("connection", ws, req);
  });
});

export async function startServer(
  appUpdater: AppUpdater,
  logger: Logger,
  logFiles: LogFiles, // [ext]
): Promise<number> {
  const configStore = new ConfigStore(eventPipe);
  await gameData.start(); // [ext]
  // [ext] rotas do addon; leem a config salva (ex.: comando de IA)
  addExtRoutes(server, {
    toolStorage: new ToolStorage(
      path.join(app.getPath("userData"), "apt-data", "tool-storage"),
    ),
    loadConfig: async () => await configStore.load(),
    documentsDir: () => app.getPath("documents"),
    devServerUrl: process.env.VITE_DEV_SERVER_URL,
    localFunction: inDev ? localFunction : undefined,
    lootFilter: {
      documentsDir: devProfileDir && path.join(devProfileDir, "Documents"),
      cacheDir: path.join(app.getPath("userData"), "apt-data", "loot-filter"),
      // Empacotado: o renderer fica ao lado do main (mesma raiz do servidor estático);
      // em dev, a pasta public do renderer no repositório.
      bundledPath: [
        path.join(__dirname, "ext-data", "loot-filter", "default.filter"),
        path.resolve(
          __dirname,
          "../../renderer/public/ext-data/loot-filter/default.filter",
        ),
      ],
      soundDirs: [
        path.join(__dirname, "ext-data", "loot-filter", "sounds"),
        path.resolve(
          __dirname,
          "../../renderer/public/ext-data/loot-filter/sounds",
        ),
      ],
      fetch: globalThis.fetch,
    },
    openTradeLogin,
    gameData,
    appNotices,
    feedback: new Feedback({
      // Em dev só envia para o endereço que quem desenvolve disser.
      url: inDev ? (process.env.FEEDBACK_DEV_URL ?? null) : FEEDBACK_URL,
      fetch: globalThis.fetch,
      logToday: () => logFiles.today(),
      writeLog: (message) => {
        logger.write(message);
      },
      version: app.getVersion(),
      portable: !!process.env.PORTABLE_EXECUTABLE_DIR,
      gameData: () => gameData.status().using.game,
    }),
    installedGame: new InstalledGame(),
    characterImports: new CharacterImports(
      path.join(app.getPath("userData"), "apt-data", "pob-import.json"),
    ),
    pobEngine: new PobEngine({
      worker: path.join(__dirname, "pob-engine.js"),
      scripts: [
        path.join(__dirname, "ext-data", "pob-engine"),
        path.resolve(__dirname, "../../renderer/public/ext-data/pob-engine"),
      ],
      userDir: path.join(app.getPath("userData"), "apt-data", "pob-engine"),
    }),
    diskUsage: async () =>
      await measureDiskUsage(
        {
          program: app.isPackaged
            ? path.dirname(app.getPath("exe"))
            : undefined,
          updates:
            process.env.LOCALAPPDATA &&
            path.join(process.env.LOCALAPPDATA, APP_UPDATER_FOLDER),
          userData: app.getPath("userData"),
        },
        originalFs.promises,
      ),
    trashItem: async (fullPath) => {
      await shell.trashItem(fullPath);
    },
    openFolder: async (folder) => {
      const error = await shell.openPath(folder);
      if (error) throw new Error(error);
    },
  });

  websocketServer.on("connection", (socket) => {
    lastActiveClient = socket;
    socket.on("message", (bytes) => {
      // eslint-disable-next-line @typescript-eslint/no-base-to-string
      const event = JSON.parse(bytes.toString("utf-8")) as IpcEvent;
      if (event.name === "CLIENT->MAIN::used-recently") {
        lastActiveClient = socket;
      }
      evBus.emit(event.name, event.payload);
    });
    socket.on("close", () => {
      const clients = websocketServer.clients;
      if (clients.size === 1) {
        lastActiveClient = clients.values().next().value!;
        evBus.emit("CLIENT->MAIN::used-recently", { isOverlay: true });
      }
    });
    sendEventTo("last-active", {
      name: "MAIN->CLIENT::log-entry",
      payload: { message: logger.history },
    });
  });

  server.addListener("request", async (req, res) => {
    if (req.url === "/config") {
      if (refuseOutsider(req, res)) return; // [ext]
      res.setHeader("content-type", "application/json");
      const resBody: HostState = {
        version: app.getVersion(),
        updater: appUpdater.info,
        contents: await configStore.load(),
      };
      res.end(JSON.stringify(resBody));
    }
  });

  let port = process.env.VITE_DEV_SERVER_URL ? 8584 : 0;
  let host = "127.0.0.1";
  // --listen=[host][:port]
  const listenOpt = process.argv.find((arg) => arg.startsWith("--listen"));
  if (listenOpt) {
    const [hostArg, portArg] = listenOpt.split("=")[1].split(":");
    if (hostArg) host = hostArg;
    if (portArg) port = parseInt(portArg, 10);
  }

  return await new Promise((resolve, reject) => {
    server
      .listen({ port, host })
      .once("error", reject)
      .once("listening", () => {
        resolve((server.address() as AddressInfo).port);
      });
  });
}
