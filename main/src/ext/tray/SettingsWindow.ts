import path from "path";
import { app, BrowserWindow, dialog, shell } from "electron";
import { APP_ID, APP_NAME } from "../../../../ipc/ext/brand";
import { SETTINGS_WINDOW_QUERY } from "../../../../ipc/ext/settings-window";

let quitting = false;
app.on("before-quit", () => {
  quitting = true;
});

/**
 * Janela comum só com as configurações, para quando o jogo está fechado (a bandeja usa
 * o overlay quando o jogo está aberto). Uma por vez: pedir de novo traz a mesma à frente.
 * Ela fecha sozinha ao salvar ou cancelar (renderer, modo `?mode=settings`).
 */
export class SettingsWindow {
  private window?: BrowserWindow;

  open(port: number) {
    if (this.window && !this.window.isDestroyed()) {
      if (this.window.isMinimized()) {
        this.window.restore();
      }

      this.window.show();
      this.window.focus();
      return;
    }

    const win = new BrowserWindow({
      title: APP_NAME,
      icon: path.join(__dirname, process.env.STATIC!, "icon.png"),
      width: 880,
      height: 720,
      minWidth: 640,
      minHeight: 520,
      backgroundColor: "#1f2937",
      autoHideMenuBar: true,
      webPreferences: {
        allowRunningInsecureContent: false,
        spellcheck: false,
      },
    });
    win.setMenu(null);

    // Com o id do app instalado, a barra de tarefas mostraria o ícone dele, que pode ser de outra versão.
    if (process.env.VITE_DEV_SERVER_URL && process.platform === "win32") {
      win.setAppDetails({ appId: `${APP_ID}.dev` });
    }

    // O título vem do app, não da página.
    win.on("page-title-updated", (event) => {
      event.preventDefault();
    });
    // Aparece na hora com o fundo escuro; não depende do "ready-to-show", que pode não vir.
    win.webContents.on(
      "did-fail-load",
      (_event, code, description, url, isMainFrame) => {
        if (!isMainFrame || code === -3 /* ERR_ABORTED */) {
          return;
        }

        dialog.showErrorBox(
          APP_NAME,
          `Não foi possível abrir as configurações.\n${description} (${code})\n${url}`,
        );
      },
    );
    win.on("closed", () => {
      this.window = undefined;
    });
    // Alterações não salvas: no X da janela o renderer cancela o fechamento pelo
    // beforeunload e mostra o próprio diálogo. Recarregar a página (modo dev) e sair
    // do app pela bandeja não são bloqueados. "close" vem antes do beforeunload.
    let closing = false;
    win.on("close", () => {
      closing = true;
    });
    win.webContents.on("will-prevent-unload", (event) => {
      if (closing && !quitting) {
        closing = false; // fica aberta; o diálogo decide
        return;
      }

      event.preventDefault(); // deixa descarregar
    });
    win.webContents.setWindowOpenHandler((details) => {
      shell.openExternal(details.url);
      return { action: "deny" };
    });

    const base =
      process.env.VITE_DEV_SERVER_URL || `http://localhost:${port}/index.html`;
    const sep = base.includes("?") ? "&" : "?";
    win.loadURL(`${base}${sep}${SETTINGS_WINDOW_QUERY}`).catch(() => undefined);
    this.window = win;
  }
}
