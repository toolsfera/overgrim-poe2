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
    if (!button || button.isDestroyed()) return;
    const at = bounds.get(name);
    if (!inGame() || !at) {
      button.hide();
      return;
    }
    button.setBounds(at);
    button.showInactive();
    button.setAlwaysOnTop(true, "screen-saver");
  };
  const sync = () => {
    [...windows.keys()].forEach(syncOne);
  };
  const place = (at: Rectangle & { window: string }) => {
    bounds.set(at.window, {
      x: Math.round(at.x),
      y: Math.round(at.y),
      width: Math.round(at.width),
      height: Math.round(at.height),
    });
    syncOne(at.window);
  };
  overlay.webContents.on("did-create-window", (created, { frameName }) => {
    if (!isHudButtonWindow(frameName)) return;
    windows.set(frameName, created);
    created.on("closed", () => {
      if (windows.get(frameName) === created) windows.delete(frameName);
    });
    syncOne(frameName);
  });
  return { sync, place };
}
