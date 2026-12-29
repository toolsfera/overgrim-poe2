import { EventEmitter } from "node:events";
import { beforeEach, expect, it, vi } from "vitest";
import { GameWindow } from "../../main/src/windowing/GameWindow";
import { OverlayWindow } from "../../main/src/windowing/OverlayWindow";
import type { Logger } from "../../main/src/RemoteLogger";
import type { ServerEvents } from "../../main/src/server";

const mocks = vi.hoisted(() => ({
  activateOverlay: vi.fn(),
  focusTarget: vi.fn(),
  foregroundTitle: vi.fn<() => string>(),
  browser: null as EventEmitter | null,
  controller: null as EventEmitter | null,
}));

vi.mock("electron", () => ({
  BrowserWindow: class extends EventEmitter {
    constructor() {
      super();
      mocks.browser = this;
    }
    webContents = { on: vi.fn(), setWindowOpenHandler: vi.fn() };
    isVisible() {
      return true;
    }
    setMenu() {}
  },
  Menu: { buildFromTemplate: vi.fn() },
}));
vi.mock("../../main/node_modules/electron-overlay-window/dist/index.js", () => {
  const events = new EventEmitter();
  mocks.controller = events;
  return {
    OVERLAY_WINDOW_OPTS: {},
    OverlayController: {
      events,
      attachByTitle: vi.fn(),
      activateOverlay: mocks.activateOverlay,
      focusTarget: mocks.focusTarget,
    },
  };
});
vi.mock("uiohook-napi", () => ({ uIOhook: { keyTap: vi.fn() } }));
vi.mock("../../main/src/ext/windowing/hud-button", () => ({
  watchHudButton: () => ({ sync: vi.fn() }),
}));
vi.mock("../../main/src/ext/windowing/gem-screen", () => ({
  watchGemScreen: () => ({ sync: vi.fn() }),
}));
vi.mock("../../main/src/ext/windowing/foreground-title", () => ({
  foregroundTitle: mocks.foregroundTitle,
}));

const gameTitle = "Path of Exile 2";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("STATIC", "public");
  mocks.controller!.removeAllListeners();
});

function attach() {
  const sendEventTo = vi.fn();
  const server = {
    sendEventTo,
    onEventAnyClient: vi.fn(),
  } as unknown as ServerEvents;
  const game = new GameWindow();
  const overlay = new OverlayWindow(
    server,
    { write: vi.fn() } as unknown as Logger,
    game,
  );
  overlay.updateOpts("Shift + Space", gameTitle, false);
  mocks.controller!.emit("attach", {});
  mocks.controller!.emit("focus");
  return { game, overlay, sendEventTo };
}

it("retoma o overlay aberto e conserva o modo de abertura ao voltar de outro aplicativo", () => {
  const { game, overlay, sendEventTo } = attach();
  overlay.toggleActiveState();
  mocks.foregroundTitle.mockReturnValue("Outra janela");
  mocks.browser!.emit("blur");

  mocks.controller!.emit("focus");
  expect(mocks.activateOverlay).toHaveBeenCalledTimes(2);
  expect(game.isActive).toBe(false);
  expect(overlay.isInteractable).toBe(true);
  expect(sendEventTo).toHaveBeenLastCalledWith("broadcast", {
    name: "MAIN->OVERLAY::focus-change",
    payload: expect.objectContaining({ game: false, overlay: true }),
  });

  overlay.toggleActiveState();
  expect(mocks.focusTarget).toHaveBeenCalledOnce();
  expect(overlay.isInteractable).toBe(false);
});

it("deixa o jogo em foco quando o overlay estava fechado ou foi fechado de propósito", () => {
  const { game, overlay } = attach();
  mocks.controller!.emit("blur");
  mocks.controller!.emit("focus");
  expect(mocks.activateOverlay).not.toHaveBeenCalled();

  overlay.assertOverlayActive();
  mocks.foregroundTitle.mockReturnValue(gameTitle);
  mocks.browser!.emit("blur");
  mocks.controller!.emit("focus");
  expect(mocks.activateOverlay).toHaveBeenCalledOnce();
  expect(game.isActive).toBe(true);
  expect(overlay.isInteractable).toBe(false);
});
