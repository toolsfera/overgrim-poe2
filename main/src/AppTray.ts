import path from "path";
import fs from "fs/promises";
import { app, Tray, Menu, shell, nativeImage, dialog } from "electron";
import type { MenuItemConstructorOptions } from "electron";
import type { ServerEvents } from "./server";
import type { UpdateInfo } from "../../ipc/types";
import type { AppUpdater } from "./AppUpdater";
import type { GameWindow } from "./windowing/GameWindow";
import type { OverlayWindow } from "./windowing/OverlayWindow";
import { APP_NAME, APP_RELEASES_URL, APP_SITE_URL } from "../../ipc/ext/brand"; // [ext]
import { trayText } from "./ext/tray/tray-text"; // [ext]
import { SettingsWindow } from "./ext/tray/SettingsWindow"; // [ext]

/**
 * [ext] Bandeja: cada item faz o que diz. Mostra o estado real do jogo e da atualização,
 * e "Configurações" abre por cima do jogo quando ele está aberto ou numa janela própria
 * quando não está.
 */
export class AppTray {
  public overlayKey = "Shift + Space";
  private tray: Tray;
  private serverPort = 0;
  private language: string | undefined;
  private windowTitle = "Path of Exile 2";
  private game?: GameWindow;
  private overlay?: OverlayWindow;
  private updater?: AppUpdater;
  private settingsWindow = new SettingsWindow();
  /** O usuário pediu a verificação: o resultado vira uma mensagem na tela. */
  private manualCheck = false;

  constructor(server: ServerEvents) {
    let trayImage = nativeImage.createFromPath(
      path.join(
        __dirname,
        process.env.STATIC!,
        process.platform === "win32" ? "icon.ico" : "icon.png",
      ),
    );

    if (process.platform === "darwin") {
      // Mac image size needs to be smaller, or else it looks huge. Size
      // guideline is from https://iconhandbook.co.uk/reference/chart/osx/
      trayImage = trayImage.resize({ width: 22, height: 22 });
    }

    this.tray = new Tray(trayImage);
    // No Windows, clicar no ícone abre as configurações; o botão direito mostra o menu.
    if (process.platform === "win32") {
      this.tray.on("click", () => {
        this.openSettings();
      });
    }
    this.rebuildMenu();

    server.onEventAnyClient("CLIENT->MAIN::user-action", ({ action }) => {
      if (action === "quit") {
        app.quit();
      }
    });
  }

  /** Liga a bandeja ao jogo, ao overlay e ao atualizador assim que eles existem. */
  connect(parts: {
    game: GameWindow;
    overlay: OverlayWindow;
    updater: AppUpdater;
  }) {
    this.game = parts.game;
    this.overlay = parts.overlay;
    this.updater = parts.updater;
    this.game.on("attach-change", () => {
      this.rebuildMenu();
    });
    this.updater.onInfoChange((info) => {
      this.rebuildMenu();
      if (this.manualCheck && info.state !== "checking-for-update") {
        this.manualCheck = false;
        this.showUpdateResult(info);
      }
    });
    this.rebuildMenu();
  }

  setServerPort(port: number) {
    this.serverPort = port;
    this.rebuildMenu();
  }

  setHostConfig(cfg: {
    overlayKey: string;
    appLanguage: string;
    windowTitle: string;
  }) {
    this.overlayKey = cfg.overlayKey;
    this.language = cfg.appLanguage;
    this.windowTitle = cfg.windowTitle || this.windowTitle;
    this.rebuildMenu();
    this.flushAnnounce();
  }

  /** Chamado quando o usuário abre o app de novo com ele já rodando. */
  showSettings() {
    this.openSettings();
  }

  private pendingAnnounce: boolean | undefined;

  /**
   * Avisa que o app abriu, já que ele só vive na bandeja. Na primeira execução abre
   * as configurações; nas demais mostra uma notificação. Espera o idioma da config.
   */
  announceStart(isFirstRun: boolean) {
    this.pendingAnnounce = isFirstRun;
    if (this.language) this.flushAnnounce();
  }

  private flushAnnounce() {
    const isFirstRun = this.pendingAnnounce;
    if (isFirstRun === undefined) return;
    this.pendingAnnounce = undefined;
    if (isFirstRun) {
      this.openSettings();
      return;
    }
    if (process.platform !== "win32") return;
    const t = trayText(this.language);
    this.tray.displayBalloon({
      iconType: "info",
      title: APP_NAME,
      content: this.game?.isAttached
        ? t.runningGameOpen(this.overlayKey)
        : t.runningGameClosed(this.overlayKey),
    });
  }

  private openSettings() {
    if (!this.serverPort) return;
    if (this.overlay?.openSettings()) return;
    this.settingsWindow.open(this.serverPort);
  }

  private statusLine(): string {
    const t = trayText(this.language);
    if (!this.serverPort) return t.starting;
    if (!this.game?.isAttached) return t.gameClosed(this.windowTitle);
    if (this.game.hasAccess === false) return t.gameNoAccess;
    return t.gameReady(this.overlayKey);
  }

  private updateItem(info: UpdateInfo | undefined): MenuItemConstructorOptions {
    const t = trayText(this.language);
    const check = () => {
      this.checkForUpdates().catch(() => undefined);
    };
    switch (info?.state) {
      case "checking-for-update":
        return { label: t.checkingUpdate, enabled: false };
      case "update-available":
        // Portátil/sem download automático: manda para a página da versão.
        return info.noDownloadReason
          ? {
              label: t.downloadUpdate(info.version),
              click: () => {
                shell.openExternal(APP_RELEASES_URL).catch(() => undefined);
              },
            }
          : { label: t.downloadingUpdate(info.version), enabled: false };
      case "update-downloaded":
        return {
          label: t.installUpdate(info.version),
          click: () => {
            this.updater?.installAndRestart();
          },
        };
      case "update-not-available":
        return { label: t.upToDate, click: check };
      case "error":
        return { label: t.updateFailed, click: check };
      default:
        return {
          label: t.checkUpdate,
          click: check,
          enabled: Boolean(this.updater),
        };
    }
  }

  private async checkForUpdates() {
    if (!this.updater) return;
    this.manualCheck = true;
    const supported = await this.updater.checkNow();
    if (!supported && this.manualCheck) {
      this.manualCheck = false;
      const t = trayText(this.language).updateDialog;
      await dialog.showMessageBox({
        type: "info",
        title: APP_NAME,
        message: t.unsupported,
        buttons: [t.ok],
      });
    }
  }

  private showUpdateResult(info: UpdateInfo) {
    const t = trayText(this.language).updateDialog;
    const show = async (
      type: "info" | "warning",
      message: string,
      buttons: string[] = [t.ok],
    ) =>
      await dialog.showMessageBox({ type, title: APP_NAME, message, buttons });

    switch (info.state) {
      case "update-not-available":
        show("info", t.upToDate(app.getVersion())).catch(() => undefined);
        break;
      case "update-available":
        if (info.noDownloadReason) {
          show("info", t.available(info.version), [t.openPage, t.later])
            .then(async ({ response }) => {
              if (response === 0) {
                await shell.openExternal(APP_RELEASES_URL);
              }
            })
            .catch(() => undefined);
        } else {
          // Download automático: avisa de novo quando terminar.
          this.manualCheck = true;
          show("info", t.downloading(info.version)).catch(() => undefined);
        }
        break;
      case "update-downloaded":
        show("info", t.downloaded(info.version), [t.installNow, t.later])
          .then(({ response }) => {
            if (response === 0) this.updater?.installAndRestart();
          })
          .catch(() => undefined);
        break;
      case "error": {
        const reason = this.updater?.lastError ?? "";
        const notPublished = /\b40[34]\b|private|Unable to find latest/i.test(
          reason,
        );
        show(
          "warning",
          `${notPublished ? t.notPublished : t.failed}\n\n${reason.split("\n")[0]}`,
        ).catch(() => undefined);
        break;
      }
    }
  }

  private async openConfigFolder() {
    const t = trayText(this.language);
    const folder = path.join(app.getPath("userData"), "apt-data");
    try {
      // Na primeira execução a pasta pode ainda não existir.
      await fs.mkdir(folder, { recursive: true });
      const error = await shell.openPath(folder);
      if (error) throw new Error(error);
    } catch (e) {
      dialog.showErrorBox(APP_NAME, `${t.configFolderError}\n${folder}\n${e}`);
    }
  }

  rebuildMenu() {
    const t = trayText(this.language);
    const status = this.statusLine();
    this.tray.setToolTip(`${APP_NAME} v${app.getVersion()}\n${status}`);

    const contextMenu = Menu.buildFromTemplate([
      { label: `${APP_NAME} v${app.getVersion()}`, enabled: false },
      { label: status, enabled: false },
      { type: "separator" },
      {
        label: t.settings,
        enabled: this.serverPort > 0,
        click: () => {
          this.openSettings();
        },
      },
      this.updateItem(this.updater?.info),
      { type: "separator" },
      {
        label: t.openSite,
        click: () => {
          shell.openExternal(APP_SITE_URL).catch(() => undefined);
        },
      },
      {
        label: t.openConfigFolder,
        click: () => {
          this.openConfigFolder().catch(() => undefined);
        },
      },
      {
        label: t.quit,
        click: () => {
          app.quit();
        },
      },
    ]);

    this.tray.setContextMenu(contextMenu);
  }
}
