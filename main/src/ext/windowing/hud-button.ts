import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  Rectangle,
} from "electron";
import { HUD_BUTTON_WINDOW } from "../../../../ipc/ext/hud-button";

/**
 * Janelinha dos botões que ficam no jogo. O overlay fechado deixa o mouse passar direto para o jogo,
 * então o botão precisa de uma janela própria; `focusable: false` faz o clique nela não tirar o foco
 * do jogo. Quem abre, desenha e fecha é a página do overlay, no mesmo processo dela.
 */
const OPTIONS: BrowserWindowConstructorOptions = {
  show: false,
  frame: false,
  transparent: true,
  focusable: false,
  skipTaskbar: true,
  resizable: false,
  movable: true,
  minimizable: false,
  maximizable: false,
  fullscreenable: false,
  minWidth: 1,
  minHeight: 1,
  hasShadow: false,
  alwaysOnTop: true,
};

export const hudButtonOptions = (frameName: string) =>
  frameName === HUD_BUTTON_WINDOW ? OPTIONS : undefined;

/**
 * Mostra a janelinha só com o jogo na frente: `sync` avisa quando isso muda. O tamanho e o lugar vêm
 * por `place`, porque uma janela aberta pela página não pode ter menos de 100 px.
 */
export function watchHudButton(overlay: BrowserWindow, inGame: () => boolean) {
  let button: BrowserWindow | undefined;
  let bounds: Rectangle | undefined;
  const place = (at: Rectangle) => {
    bounds = {
      x: Math.round(at.x),
      y: Math.round(at.y),
      width: Math.round(at.width),
      height: Math.round(at.height),
    };
    sync();
  };
  const sync = () => {
    if (!button || button.isDestroyed()) return;
    if (!inGame() || !bounds) {
      button.hide();
      return;
    }
    button.setBounds(bounds);
    button.showInactive();
    button.setAlwaysOnTop(true, "screen-saver");
  };
  overlay.webContents.on("did-create-window", (created, { frameName }) => {
    if (frameName !== HUD_BUTTON_WINDOW) return;
    button = created;
    created.on("closed", () => {
      if (button === created) button = undefined;
    });
    sync();
  });
  return { sync, place };
}
