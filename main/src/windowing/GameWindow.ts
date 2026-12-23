import type { BrowserWindow } from "electron";
import { EventEmitter } from "events";
import { OverlayController, AttachEvent } from "electron-overlay-window";

export interface GameWindow {
  on: ((
    event: "active-change",
    listener: (isActive: boolean) => void,
  ) => this) &
    // [ext] o jogo abriu/fechou (ou mudou o acesso); a bandeja mostra o estado real
    ((event: "attach-change", listener: () => void) => this);
}
export class GameWindow extends EventEmitter {
  private _isActive = false;
  private _isTracking = false;
  // [ext] janela do jogo encontrada, e se dá para controlá-la (false = jogo como administrador)
  private _isAttached = false;
  private _hasAccess: boolean | undefined = undefined;

  get bounds() {
    return OverlayController.targetBounds;
  }

  get isAttached() {
    return this._isAttached;
  }

  get hasAccess() {
    return this._hasAccess;
  }

  get isActive() {
    return this._isActive;
  }

  set isActive(active: boolean) {
    if (this.isActive !== active) {
      this._isActive = active;
      this.emit("active-change", this._isActive);
    }
  }

  get uiSidebarWidth() {
    // sidebar is 370px at 800x600
    const ratio = 370 / 600;
    return Math.round(this.bounds.height * ratio);
  }

  attach(window: BrowserWindow | undefined, title: string) {
    if (!this._isTracking) {
      OverlayController.events.on("focus", () => {
        this.isActive = true;
      });
      OverlayController.events.on("blur", () => {
        this.isActive = false;
      });
      // [ext]
      OverlayController.events.on("attach", (e: AttachEvent) => {
        this._isAttached = true;
        this._hasAccess = e.hasAccess;
        this.emit("attach-change");
      });
      OverlayController.events.on("detach", () => {
        this._isAttached = false;
        this._hasAccess = undefined;
        this.emit("attach-change");
      });
      OverlayController.attachByTitle(window, title, {
        hasTitleBarOnMac: true,
      });
      this._isTracking = true;
    }
  }

  onAttach(cb: (hasAccess: boolean | undefined) => void) {
    OverlayController.events.on("attach", (e: AttachEvent) => {
      cb(e.hasAccess);
    });
  }

  screenshot() {
    return OverlayController.screenshot();
  }
}
