import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  Rectangle,
} from "electron";
import { isHudButtonWindow } from "../../../../ipc/ext/hud-button";

/**
 * Janelinhas dos botões que ficam no jogo, uma por widget. O overlay fechado deixa o mouse passar direto para o jogo,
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
  isHudButtonWindow(frameName) ? OPTIONS : undefined;

/**
 * Mostra as janelinhas só com o jogo na frente: `sync` avisa quando isso muda. O tamanho e o lugar vêm
 * por `place`, porque uma janela aberta pela página não pode ter menos de 100 px.
 */
export function watchHudButton(overlay: BrowserWindow, inGame: () => boolean) {
  const windows = new Map<string, BrowserWindow>();
  const bounds = new Map<string, Rectangle>();
  const syncOne = (name: string) => {
    const button = windows.get(name);

    if (!button || button.isDestroyed()) {
      return;
    }

    const place = bounds.get(name);

    if (!inGame() || !place) {
      button.hide();
      return;
    }

    button.setBounds(place);
    button.showInactive();
    button.setAlwaysOnTop(true, "screen-saver");
  };
  const sync = () => {
    [...windows.keys()].forEach(syncOne);
  };
  const place = (place: Rectangle & { window: string }) => {
    bounds.set(place.window, {
      x: Math.round(place.x),
      y: Math.round(place.y),
      width: Math.round(place.width),
      height: Math.round(place.height),
    });
    syncOne(place.window);
  };
  overlay.webContents.on("did-create-window", (created, { frameName }) => {
    if (!isHudButtonWindow(frameName)) {
      return;
    }

    windows.set(frameName, created);
    created.on("closed", () => {
      if (windows.get(frameName) === created) {
        windows.delete(frameName);
      }
    });
    syncOne(frameName);
  });
  return { sync, place };
}
