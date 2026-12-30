import { BrowserWindow } from "electron";
import { APP_NAME } from "../../../../ipc/ext/brand";
import type { TradeHost } from "../../../../ipc/ext/trade-login";

let current: { window: BrowserWindow; closed: Promise<void> } | undefined;

/**
 * Página oficial de login do trade numa janela do app. A conta é digitada no site da
 * GGG: o app não lê a senha, só passa a usar a sessão (a mesma do proxy do trade). O
 * endereço fica no título, para o jogador conferir onde está. Fecha sozinha ao entrar.
 */
export async function openTradeLogin(host: TradeHost): Promise<void> {
  if (current) {
    current.window.show();
    current.window.focus();
    await current.closed;
    return;
  }

  const window = new BrowserWindow({
    title: APP_NAME,
    width: 1000,
    height: 800,
    autoHideMenuBar: true,
    // Acima do jogo em janela sem borda, senão abriria escondida atrás dele.
    alwaysOnTop: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  window.setMenu(null);
  const closed = new Promise<void>((resolve) => {
    window.on("closed", () => {
      current = undefined;
      resolve();
    });
  });
  current = { window, closed };

  window.on("page-title-updated", (event) => {
    event.preventDefault();
  });
  window.webContents.on("did-navigate", (_event, url) => {
    const address = new URL(url);
    window.setTitle(`${address.host} - ${APP_NAME}`);

    // Depois de entrar, o site leva para a página da conta.
    if (address.host === host && address.pathname.startsWith("/my-account")) {
      window.close();
    }
  });
  // ERR_ABORTED acontece em redirecionamentos (Steam, Epic); a janela segue aberta.
  window.loadURL(`https://${host}/login`).catch(() => undefined);
  await closed;
}
