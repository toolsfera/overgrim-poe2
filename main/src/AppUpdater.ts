import { autoUpdater } from "electron-updater";
import type { ServerEvents } from "./server";
import type { UpdateInfo } from "../../ipc/types";
import { resolveAutoUpdatePolicy } from "./ext/startup/auto-update-policy"; // [ext]

export class AppUpdater {
  private _checkedAtStartup = false;
  private _autoUpdate = false; // [ext] desligado por padrão até o usuário ligar
  private _info: UpdateInfo = { state: "initial" };

  private currentPolicy() {
    return resolveAutoUpdatePolicy({
      enabled: this._autoUpdate,
      isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
      platform: process.platform,
      hasNoUpdatesFlag: process.argv.includes("--no-updates"),
    });
  }

  public get noAutoUpdatesReason(): Extract<
    UpdateInfo,
    { state: "update-available" }
  >["noDownloadReason"] {
    return this.currentPolicy().noDownloadReason;
  }

  get info() {
    return this._info;
  }

  set info(info: UpdateInfo) {
    this._info = info;
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::updater-state",
      payload: info,
    });
    for (const cb of this._listeners) cb(info); // [ext]
  }

  // [ext] a bandeja acompanha o estado da atualização e oferece a ação certa
  private _listeners: Array<(info: UpdateInfo) => void> = [];

  onInfoChange(cb: (info: UpdateInfo) => void) {
    this._listeners.push(cb);
  }

  /** Motivo da última falha, para a bandeja explicar o erro. */
  lastError: string | undefined;

  /** Verificação pedida pelo usuário. `false` quando esta build não procura atualização. */
  async checkNow(): Promise<boolean> {
    try {
      const result = await autoUpdater.checkForUpdates();
      return result !== null;
    } catch {
      return true; // o evento "error" já registrou o motivo
    }
  }

  installAndRestart() {
    autoUpdater.quitAndInstall(false);
  }

  constructor(private server: ServerEvents) {
    setInterval(
      () => {
        if (this.currentPolicy().allowAutoCheck) {
          this.check();
        }
      },
      16 * 60 * 60 * 1000,
    );

    this.server.onEventAnyClient("CLIENT->MAIN::user-action", ({ action }) => {
      if (action === "check-for-update") {
        this.check();
      } else if (action === "update-and-restart") {
        autoUpdater.quitAndInstall(false);
      }
    });

    // https://www.electron.build/configuration/nsis.html#portable
    this.applyPolicy();

    autoUpdater.on("checking-for-update", () => {
      this.info = { state: "checking-for-update" };
    });
    autoUpdater.on("update-available", (info: { version: string }) => {
      this.info = {
        state: "update-available",
        version: info.version,
        noDownloadReason: this.noAutoUpdatesReason,
      };
    });
    autoUpdater.on("update-not-available", () => {
      this.info = { state: "update-not-available", checkedAt: Date.now() };
    });
    autoUpdater.on("error", (err: Error) => {
      this.lastError = err.message; // [ext]
      this.info = { state: "error", checkedAt: Date.now() };
    });
    autoUpdater.on("update-downloaded", (info: { version: string }) => {
      this.info = { state: "update-downloaded", version: info.version };
    });
    // on('download-progress') https://github.com/electron-userland/electron-builder/issues/2521
  }

  private applyPolicy() {
    const policy = this.currentPolicy();
    autoUpdater.autoDownload = policy.autoDownload;
    autoUpdater.autoInstallOnAppQuit = policy.autoInstallOnAppQuit;
    return policy;
  }

  /** [ext] Aplica a preferência do usuário sem checar sozinho quando desligada. */
  setAutoUpdate(enabled: boolean) {
    this._autoUpdate = enabled;
    const policy = this.applyPolicy();
    if (policy.allowAutoCheck && !this._checkedAtStartup) {
      this.checkAtStartup();
    }
  }

  checkAtStartup() {
    if (!this._checkedAtStartup && this.currentPolicy().allowAutoCheck) {
      this._checkedAtStartup = true;
      this.check();
    }
  }

  private check = async () => {
    try {
      await autoUpdater.checkForUpdates();
    } catch {
      // handled by event
    }
  };
}
