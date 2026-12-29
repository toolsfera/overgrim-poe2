import path from "path";
import { BrowserWindow, dialog, shell, Menu } from "electron";
import {
  OverlayController,
  OVERLAY_WINDOW_OPTS,
} from "electron-overlay-window";
import type { ServerEvents } from "../server";
import type { Logger } from "../RemoteLogger";
import type { GameWindow } from "./GameWindow";
import { APP_NAME } from "../../../ipc/ext/brand"; // [ext]
import { uIOhook, UiohookKey } from "uiohook-napi"; // [ext]
import { hudButtonOptions, watchHudButton } from "../ext/windowing/hud-button"; // [ext]
import { watchGemScreen } from "../ext/windowing/gem-screen"; // [ext]
import { foregroundTitle } from "../ext/windowing/foreground-title"; // [ext]

/** [ext] Quanto tempo a tela do overlay fica carregada sem o jogo aberto. */
const UNLOAD_AFTER_MS = 3 * 60 * 1000;

export class OverlayWindow {
  public isInteractable = false;
  public wasUsedRecently = true;
  /** [ext] o overlay pausou o jogo com Esc: ao voltar ao jogo, outro Esc retoma. */
  public resumeGameOnFocus = false;
  /** [ext] atalhos que abrem uma janela focada (Ctrl+D, Ctrl+E...): apertar de novo fecha. */
  public closeKeys = new Set<string>();
  private window?: BrowserWindow;
  /** [ext] mostra ou esconde a janelinha do botão que fica no jogo. */
  private syncHudButton = () => {};
  private overlayKey: string = "Shift + Space";
  private isOverlayKeyUsed = false;
  /** [ext] O overlay de agora foi aberto pela tecla dele: a página que recarrega precisa saber. */
  private openedByKey = false;
  /** [ext] há um diálogo por cima das janelas do overlay. */
  private dialogOpen = false;
  private shouldShowOverlay = true;
  private hideOverlayOnBlur = false;
  private gameWindowTitle = ""; // [ext]
  private restoreOnGameFocus = false; // [ext]
  // [ext] Tela do overlay descarregada enquanto o jogo está fechado.
  private appUrl: string | undefined;
  private pageReady = false;
  private announceAttachOnReady = false;
  private unloadTimer: NodeJS.Timeout | undefined;

  constructor(
    private server: ServerEvents,
    private logger: Logger,
    private poeWindow: GameWindow,
  ) {
    this.server.onEventAnyClient(
      "OVERLAY->MAIN::focus-game",
      this.assertGameActive,
    );
    this.poeWindow.on("active-change", this.handlePoeWindowActiveChange);
    this.poeWindow.onAttach(this.handleOverlayAttached);

    // [ext]
    this.server.onEventAnyClient("OVERLAY->MAIN::dialog-open", (e) => {
      this.dialogOpen = e.open;
      // Um diálogo aberto com o overlay inativo (resposta que chega com o jogo em foco) não receberia cliques.
      if (e.open && this.window) this.assertOverlayActive();
    });
    this.server.onEventAnyClient("CLIENT->MAIN::used-recently", (e) => {
      this.wasUsedRecently = e.isOverlay;
      if (e.isOverlay) this.dialogOpen = false; // [ext] a página recarregou
      // [ext] a tela do overlay montou; se ela recarregou porque o jogo abriu,
      // repete o aviso "pronto" que ela perdeu enquanto carregava
      if (e.isOverlay && !this.pageReady) {
        this.pageReady = true;
        if (this.announceAttachOnReady) {
          this.announceAttachOnReady = false;
          this.server.sendEventTo("broadcast", {
            name: "MAIN->OVERLAY::overlay-attached",
            payload: undefined,
          });
        }
      }
      // [ext] se a página recarregou enquanto o overlay já estava ativo, reenvia o foco
      if (e.isOverlay && this.isInteractable) {
        this.server.sendEventTo("broadcast", {
          name: "MAIN->OVERLAY::focus-change",
          payload: {
            game: this.poeWindow.isActive,
            overlay: this.isInteractable,
            usingHotkey: this.openedByKey,
          },
        });
      }
    });

    if (process.argv.includes("--no-overlay")) return;

    this.server.onEventAnyClient("OVERLAY->MAIN::render-state", (e) => {
      this.shouldShowOverlay = e.shouldShow;
      this.syncWindowVisibility();
    });

    this.window = new BrowserWindow({
      icon: path.join(__dirname, process.env.STATIC!, "icon.png"),
      ...OVERLAY_WINDOW_OPTS,
      width: 800,
      height: 600,
      webPreferences: {
        allowRunningInsecureContent: false,
        webviewTag: true,
        spellcheck: false,
      },
    });

    // [ext] Suspende o foco do overlay quando a pessoa troca de aplicativo.
    this.window.on("blur", () => {
      if (!this.isInteractable || !this.poeWindow.isAttached) return;
      const title = foregroundTitle();
      this.restoreOnGameFocus =
        title !== undefined && title !== this.gameWindowTitle;
    });
    this.window.on("focus", () => {
      this.restoreOnGameFocus = false;
    });

    this.window.setMenu(
      Menu.buildFromTemplate([
        { role: "editMenu" },
        { role: "reload" },
        { role: "toggleDevTools" },
      ]),
    );

    this.window.webContents.on("before-input-event", this.handleExtraCommands);
    this.window.webContents.on(
      "did-attach-webview",
      (_, webviewWebContents) => {
        webviewWebContents.on("before-input-event", this.handleExtraCommands);
      },
    );

    this.window.webContents.on("did-fail-load", (_, code, desc, url) => {
      this.logger.write(
        `error [Overlay] did-fail-load ${code} ${desc} (${url})`,
      );
    });
    this.window.webContents.on("render-process-gone", (_, details) => {
      this.logger.write(
        `error [Overlay] render-process-gone: ${details.reason} (${details.exitCode})`,
      );
    });
    if (process.env.VITE_DEV_SERVER_URL) {
      this.window.webContents.on("console-message", (details) => {
        if (details.level === "warning" || details.level === "error") {
          this.logger.write(
            `debug [Overlay console:${details.level}] ${details.message} (${details.sourceId}:${details.lineNumber})`,
          );
        }
      });
    }

    // [ext] volta a carregar a tela quando o jogo abre; descarrega um tempo depois que ele fecha
    this.poeWindow.on("attach-change", this.syncPageWithGame);

    // [ext]
    const hudButton = watchHudButton(
      this.window,
      () => this.poeWindow.isActive && !this.isInteractable,
    );
    const gemScreen = watchGemScreen(
      this.poeWindow,
      this.server,
      () => this.poeWindow.isActive && !this.isInteractable,
    );
    this.syncHudButton = () => {
      hudButton.sync();
      gemScreen.sync();
    };
    this.server.onEventAnyClient("OVERLAY->MAIN::hud-button", hudButton.place);
    this.server.onEventAnyClient(
      "OVERLAY->MAIN::gem-screen-watch",
      ({ active }) => {
        gemScreen.setWatching(active);
      },
    );
    this.window.webContents.setWindowOpenHandler((details) => {
      // [ext]
      const overrideBrowserWindowOptions = hudButtonOptions(details.frameName);
      if (overrideBrowserWindowOptions)
        return { action: "allow", overrideBrowserWindowOptions };
      shell.openExternal(details.url);
      return { action: "deny" };
    });
  }

  loadAppPage(port: number) {
    const url =
      process.env.VITE_DEV_SERVER_URL || `http://localhost:${port}/index.html`;

    if (!this.window) {
      shell.openExternal(url);
      return;
    }

    this.appUrl = new URL(url).href; // [ext]
    if (process.env.VITE_DEV_SERVER_URL) {
      this.window.loadURL(url);
      this.window.webContents.openDevTools({ mode: "detach", activate: false });
    } else {
      this.window.loadURL(url);
    }
    this.syncPageWithGame(); // [ext] sem jogo, agenda descarregar
  }

  /**
   * [ext] Com o jogo fechado a tela do overlay não tem o que mostrar, mas o processo dela
   * ocupa dezenas de MB. Ela é descarregada alguns minutos depois que o jogo fecha
   * (ou do início, se ele não abrir) e recarregada assim que o jogo é encontrado.
   * A janela em si continua: é nela que o overlay se prende ao jogo.
   */
  private syncPageWithGame = () => {
    if (!this.window || !this.appUrl || process.platform !== "win32") return;
    if (this.poeWindow.isAttached) {
      clearTimeout(this.unloadTimer);
      this.unloadTimer = undefined;
      if (this.window.webContents.getURL() !== this.appUrl) {
        this.logger.write("info [ext] game found, loading overlay page");
        this.pageReady = false;
        this.announceAttachOnReady = this.poeWindow.hasAccess !== false;
        this.window.loadURL(this.appUrl).catch(() => undefined);
      }
    } else if (!this.unloadTimer) {
      if (this.restoreOnGameFocus) {
        this.restoreOnGameFocus = false;
        this.isInteractable = false;
        this.resumeGameOnFocus = false;
        this.handlePoeWindowActiveChange(false);
      }
      this.unloadTimer = setTimeout(() => {
        this.unloadTimer = undefined;
        if (!this.window || this.poeWindow.isAttached) return;
        if (this.window.webContents.getURL() !== this.appUrl) return;
        this.logger.write("info [ext] game closed, unloading overlay page");
        this.pageReady = false;
        this.window.loadURL("about:blank").catch(() => undefined);
      }, UNLOAD_AFTER_MS);
    }
  };

  /**
   * [ext] Abre as configurações por cima do jogo. Devolve false quando o overlay não tem
   * como aparecer (jogo fechado, sem acesso ou `--no-overlay`): aí a bandeja usa a janela própria.
   */
  openSettings(): boolean {
    if (
      !this.window ||
      !this.pageReady || // [ext] tela ainda carregando: usa a janela própria
      !this.poeWindow.isAttached ||
      this.poeWindow.hasAccess === false
    ) {
      return false;
    }
    this.assertOverlayActive();
    this.server.sendEventTo("broadcast", {
      name: "MAIN->OVERLAY::open-settings",
      payload: undefined,
    });
    return true;
  }

  assertOverlayActive = () => {
    if (!this.isInteractable) {
      this.isInteractable = true;

      this.onOverlayActive();

      OverlayController.activateOverlay();
      this.poeWindow.isActive = false;
    }
  };

  assertGameActive = () => {
    this.restoreOnGameFocus = false; // [ext]
    if (this.isInteractable) {
      this.isInteractable = false;
      OverlayController.focusTarget();
      this.poeWindow.isActive = true;

      this.onGameActive();
    }
  };

  toggleActiveState = () => {
    this.isOverlayKeyUsed = true;
    if (this.isInteractable) {
      this.assertGameActive();
    } else {
      this.assertOverlayActive();
    }
  };

  updateOpts(
    overlayKey: string,
    windowTitle: string,
    hideOverlayOnBlur: boolean,
  ) {
    this.overlayKey = overlayKey;
    this.gameWindowTitle = windowTitle; // [ext]
    this.poeWindow.attach(this.window, windowTitle);
    this.hideOverlayOnBlur = hideOverlayOnBlur;
  }

  /**
   * [ext] Fecha o diálogo de cima e segue no overlay; false quando não há nenhum. O estado zera
   * aqui: se a página não responder, a próxima tecla volta ao jogo.
   */
  private closeDialog(): boolean {
    if (!this.dialogOpen) return false;
    this.dialogOpen = false;
    this.server.sendEventTo("broadcast", {
      name: "MAIN->OVERLAY::close-dialog",
      payload: undefined,
    });
    return true;
  }

  private handleExtraCommands = (
    event: Electron.Event,
    input: Electron.Input,
  ) => {
    if (input.type !== "keyDown") return;

    let { code, control: ctrlKey, shift: shiftKey, alt: altKey } = input;

    if (code.startsWith("Key")) {
      code = code.slice("Key".length);
    } else if (code.startsWith("Digit")) {
      code = code.slice("Digit".length);
    }

    if (shiftKey && altKey) code = `Shift + Alt + ${code}`;
    else if (ctrlKey && shiftKey) code = `Ctrl + Shift + ${code}`;
    else if (ctrlKey && altKey) code = `Ctrl + Alt + ${code}`;
    else if (altKey) code = `Alt + ${code}`;
    else if (ctrlKey) code = `Ctrl + ${code}`;
    else if (shiftKey) code = `Shift + ${code}`;

    switch (code) {
      case "Escape":
      case "Ctrl + W": {
        event.preventDefault();
        if (this.closeDialog()) break; // [ext]
        process.nextTick(this.assertGameActive);
        break;
      }
      case this.overlayKey: {
        event.preventDefault();
        if (this.closeDialog()) break; // [ext]
        process.nextTick(this.toggleActiveState);
        break;
      }
      default: {
        // [ext] o mesmo atalho que abriu a janela fecha e devolve o jogo
        if (this.closeKeys.has(code)) {
          event.preventDefault();
          process.nextTick(this.assertGameActive);
        }
      }
    }
  };

  private handleOverlayAttached = (hasAccess?: boolean) => {
    if (hasAccess === false) {
      this.logger.write(
        "error [Overlay] PoE2 is running with administrator rights",
      );

      dialog.showErrorBox(
        "PoE2 window - No access",
        // ----------------------
        "Path of Exile 2 is running with administrator rights.\n" +
          "\n" +
          `You need to restart ${APP_NAME} with administrator rights.`, // [ext]
      );
    } else {
      this.server.sendEventTo("broadcast", {
        name: "MAIN->OVERLAY::overlay-attached",
        payload: undefined,
      });
    }
    this.syncWindowVisibility();
  };

  private handlePoeWindowActiveChange = (isActive: boolean) => {
    if (isActive && this.isInteractable && this.restoreOnGameFocus) {
      this.restoreOnGameFocus = false;
      this.onOverlayActive();
      OverlayController.activateOverlay();
      this.poeWindow.isActive = false;
      return;
    }
    if (isActive && this.isInteractable) {
      this.isInteractable = false;
    }
    // [ext] volta ao jogo depois de pausar pelo overlay: fecha o menu do Esc
    if (isActive && this.resumeGameOnFocus) {
      this.resumeGameOnFocus = false;
      setTimeout(() => {
        uIOhook.keyTap(UiohookKey.Escape);
      }, 80);
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->OVERLAY::focus-change",
      payload: {
        game: isActive,
        overlay: this.isInteractable,
        usingHotkey: this.isOverlayKeyUsed,
      },
    });
    this.openedByKey =
      this.isInteractable && (this.openedByKey || this.isOverlayKeyUsed); // [ext]
    this.isOverlayKeyUsed = false;
    this.syncWindowVisibility();
    this.syncHudButton(); // [ext]
  };

  private syncWindowVisibility() {
    if (!this.window || !this.hideOverlayOnBlur) return;

    if (
      !this.restoreOnGameFocus &&
      (this.isInteractable || (this.shouldShowOverlay && this.poeWindow.isActive))
    ) {
      this.showOverlay();
    } else if (this.window.isVisible()) {
      this.window.hide();
    }
  }

  private showOverlay() {
    if (!this.window || this.window.isVisible() || !this.hideOverlayOnBlur)
      return;

    this.window.showInactive();
    this.window.setAlwaysOnTop(true, "screen-saver");
  }

  private onGameActive() {
    this.syncWindowVisibility();
  }

  private onOverlayActive() {
    this.showOverlay();
  }
}
