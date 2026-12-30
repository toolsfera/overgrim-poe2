import { computed, ref } from "vue";
import { beforeEach, describe, expect, it } from "vitest";
import type { Widget, WidgetManager } from "@/web/overlay/interfaces";
import { OFF_GAME_FLAG, staysInGame } from "./hud-mode";
import { isPinKind, isPinned, pinWidget, unpinWidget } from "./pinned-widgets";

let widget: Widget;
const wm = {
  widgets: computed(() => [widget]),
  active: ref(true),
  show: () => (widget.wmWants = "show"),
  hide: () => (widget.wmWants = "hide"),
  setFlag(_id: number, flag: string, enabled: boolean) {
    widget.wmFlags = widget.wmFlags.filter((wmFlag) => wmFlag !== flag);

    if (enabled) {
      widget.wmFlags.push(flag);
    }
  },
} as unknown as WidgetManager;

const make = (wmType: string, wmFlags: string[] = []): Widget => ({
  wmId: 7,
  wmType,
  wmTitle: "",
  wmWants: "hide",
  wmZorder: 3,
  wmFlags,
});

describe("fixar na tela do jogo", () => {
  beforeEach(() => {
    widget = make("notepad", ["invisible-on-blur"]);
  });

  it("a anotação fixada fica no jogo; solta, volta a ser janela e continua aberta", () => {
    expect(isPinKind(widget)).toBe(false);
    pinWidget(wm, 7);
    expect(isPinned(widget)).toBe(true);
    expect(staysInGame(widget)).toBe(true);
    unpinWidget(wm, widget);
    expect(isPinned(widget)).toBe(false);
    expect(staysInGame(widget)).toBe(false);
    expect(widget.wmWants).toBe("show");
  });

  it("a lista de gemas só serve no jogo: solta, ela fecha e segue no grupo", () => {
    widget = make("ext-gem-steps", [OFF_GAME_FLAG]);
    pinWidget(wm, 7);
    expect(isPinned(widget)).toBe(true);
    unpinWidget(wm, widget);
    expect(widget.wmWants).toBe("hide");
    expect(isPinKind(widget)).toBe(true);
  });

  it("escondida pelo olho não conta como fixada; fixar traz de volta", () => {
    widget = make("experience-tracker", [OFF_GAME_FLAG, "menu::skip"]);
    widget.wmWants = "show";
    expect(isPinned(widget)).toBe(false);
    pinWidget(wm, 7);
    expect(isPinned(widget)).toBe(true);
    expect(widget.wmFlags).toEqual([]);
  });

  it("janela comum não entra", () => {
    expect(isPinKind(make("ext-bases"))).toBe(false);
  });
});
