"use strict";

import "./ext/user-data"; // [ext] precisa vir antes de tudo
import { app, systemPreferences } from "electron";
import { uIOhook } from "uiohook-napi";
import os from "node:os";
import path from "node:path"; // [ext]
import { existsSync } from "node:fs"; // [ext]
import { APP_ID } from "../../ipc/ext/brand"; // [ext]
import { LogFiles } from "./ext/feedback/log-files"; // [ext]
import {
  startServer,
  eventPipe,
  server,
  refuseOutsider, // [ext]
} from "./server";
import { Logger } from "./RemoteLogger";
import { GameWindow } from "./windowing/GameWindow";
import { OverlayWindow } from "./windowing/OverlayWindow";
import { GameConfig } from "./host-files/GameConfig";
import { Shortcuts } from "./shortcuts/Shortcuts";
import { AppUpdater } from "./AppUpdater";
import { AppTray } from "./AppTray";
import { syncStartWithWindows } from "./ext/startup/login-item"; // [ext]
import { OverlayVisibility } from "./windowing/OverlayVisibility";
import { GameLogWatcher } from "./host-files/GameLogWatcher";
import { HttpProxy } from "./proxy";
import { installExtension, VUEJS_DEVTOOLS } from "electron-devtools-installer";
import { FileWriter } from "./host-files/FileWriter";

// [ext] O lançador dev pede a saída normal do app pela mesma trava de instância.
const quitForDev = app.isPackaged && process.argv.includes("--quit-for-dev");
if (!app.requestSingleInstanceLock({ quitForDev }) || quitForDev) {
  app.exit();
}
// [ext] Abrir de novo pelo atalho ou instalador mostra as configurações.
app.on("second-instance", (_event, _argv, _cwd, data) => {
  if (
    app.isPackaged &&
    data &&
    typeof data === "object" &&
    "quitForDev" in data &&
    data.quitForDev === true
  ) {
    app.quit();
    return;
  }
  tray?.showSettings();
});
const isFirstRun = !existsSync(
  path.join(app.getPath("userData"), "apt-data", "config.json"),
); // [ext]
if (process.platform === "win32") app.setAppUserModelId(APP_ID); // [ext]

if (process.platform !== "darwin") {
  app.disableHardwareAcceleration();
}
// [ext] O Chromium deixa um processo de tela reserva carregado "por precaução"
// (~50 MB). O app tem poucas janelas e não precisa dele.
app.commandLine.appendSwitch(
  "disable-features",
  "SpareRendererForSitePerProcess",
);
app.enableSandbox();
let tray: AppTray;

(async () => {
  if (process.platform === "darwin") {
    async function ensureAccessibilityPermission(): Promise<boolean> {
      if (systemPreferences.isTrustedAccessibilityClient(false)) return true;

      // Trigger the system prompt
      systemPreferences.isTrustedAccessibilityClient(true);

      const maxWaitTime = 15000; // 15 seconds
      const startTime = Date.now();

      return await new Promise((resolve) => {
        const interval = setInterval(() => {
          if (systemPreferences.isTrustedAccessibilityClient(false)) {
            clearInterval(interval);
            resolve(true);
          }

          // Stop waiting if time runs out
          if (Date.now() - startTime > maxWaitTime) {
            clearInterval(interval);
            resolve(false);
          }
        }, 1000);
      });
    }
    const hasPermission = await ensureAccessibilityPermission();
    if (!hasPermission) {
      console.warn("Accessibility permission not granted, exiting");
      app.quit();
      return;
    }
    console.log("Accessibility permission granted, starting app");
  }

  app.on("ready", async () => {
    tray = new AppTray(eventPipe);
    // [ext]
    const logFiles = new LogFiles(
      path.join(app.getPath("userData"), "apt-data", "logs"),
    );
    const logger = new Logger(eventPipe, logFiles);
    const gameConfig = new GameConfig(eventPipe, logger);
    const poeWindow = new GameWindow();
    const appUpdater = new AppUpdater(eventPipe);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _httpProxy = new HttpProxy(server, logger, refuseOutsider);
    const fileWriter = new FileWriter(eventPipe, logger);
    const gameLogWatcher = new GameLogWatcher(eventPipe, logger, fileWriter);

    if (process.env.VITE_DEV_SERVER_URL) {
      try {
        await installExtension(VUEJS_DEVTOOLS);
        logger.write("info Vue Devtools installed");
      } catch (error) {
        logger.write(`error installing Vue Devtools: ${error}`);
        console.log(`error installing Vue Devtools: ${error}`);
      }
    }
    process.addListener("uncaughtException", (err) => {
      logger.write(`error [uncaughtException] ${err.message}, ${err.stack}`);
    });
    process.addListener("unhandledRejection", (reason) => {
      logger.write(`error [unhandledRejection] ${(reason as Error).stack}`);
    });

    // [ext] definido mais abaixo, junto com o controle do hook
    let logCfgSink: (cfg: { path: string; enabled: boolean }) => void = () =>
      undefined;
    let lastStartWithWindows: boolean | undefined; // [ext]
    setTimeout(
      async () => {
        const overlay = new OverlayWindow(eventPipe, logger, poeWindow);
        // eslint-disable-next-line no-new
        new OverlayVisibility(eventPipe, overlay, gameConfig);
        tray.connect({ game: poeWindow, overlay, updater: appUpdater }); // [ext]
        const shortcuts = await Shortcuts.create(
          logger,
          overlay,
          poeWindow,
          gameConfig,
          eventPipe,
        );
        eventPipe.onEventAnyClient(
          "CLIENT->MAIN::update-host-config",
          (cfg) => {
            overlay.updateOpts(
              cfg.overlayKey,
              cfg.windowTitle,
              cfg.hideOverlayOnBlur,
            );
            shortcuts.updateActions(
              cfg.shortcuts,
              cfg.stashScroll,
              cfg.logKeys,
              cfg.restoreClipboard,
              cfg.language,
            );
            shortcuts.updateDelay(cfg.initialDelay);
            logCfgSink({
              path: cfg.clientLog ?? "",
              enabled: cfg.readClientLog,
            }); // [ext] o watcher segue o estado do jogo
            gameConfig.readConfig(cfg.gameConfig ?? "");
            appUpdater.setAutoUpdate(cfg.autoUpdate); // [ext]
            if (cfg.startWithWindows !== lastStartWithWindows) {
              lastStartWithWindows = cfg.startWithWindows;
              try {
                syncStartWithWindows(cfg.startWithWindows, {
                  platform: process.platform,
                  isPackaged: app.isPackaged,
                  isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
                  setLoginItemSettings: (settings) =>
                    app.setLoginItemSettings(settings),
                });
              } catch (err) {
                logger.write(`error [ext] setLoginItemSettings: ${err}`);
              }
            }
            tray.setHostConfig(cfg); // [ext]
            fileWriter.restart(cfg.libraryAlpha, cfg.libraryOutputPath);
          },
        );
        // [ext] Leitura global de teclado/mouse e do Client.txt só com o jogo aberto:
        // fora dele não há atalho a atender e o app fica parado na bandeja.
        let hookRunning = false;
        let lastLogCfg: { path: string; enabled: boolean } | undefined;
        const syncBackgroundWork = () => {
          const gameOpen = process.platform !== "win32" || poeWindow.isAttached;
          if (gameOpen && !hookRunning) {
            uIOhook.start();
            hookRunning = true;
            logger.write("info [ext] keyboard/mouse hook started (game open)");
          } else if (!gameOpen && hookRunning) {
            uIOhook.stop();
            hookRunning = false;
            logger.write(
              "info [ext] keyboard/mouse hook stopped (game closed)",
            );
          }
          if (lastLogCfg) {
            gameLogWatcher
              .restart(lastLogCfg.path, lastLogCfg.enabled && gameOpen)
              .catch(() => undefined);
          }
        };
        poeWindow.on("attach-change", syncBackgroundWork);
        logCfgSink = (cfg) => {
          const changed =
            lastLogCfg?.path !== cfg.path || lastLogCfg.enabled !== cfg.enabled;
          lastLogCfg = cfg;
          if (changed) syncBackgroundWork();
        };
        syncBackgroundWork();
        const port = await startServer(appUpdater, logger, logFiles);
        // TODO: move up (currently crashes)
        logger.write(`info ${os.type()} ${os.release} / v${app.getVersion()}`);
        overlay.loadAppPage(port);
        tray.setServerPort(port); // [ext]
        tray.announceStart(isFirstRun); // [ext]
      },
      // fixes(linux): window is black instead of transparent
      process.platform === "linux" ? 1000 : 0,
    );
  });
})();
