import { describe, expect, it } from "vitest";
import { hudLeft, isOffGame, OFF_GAME_FLAG, staysInGame } from "./hud-mode";

const widget = {
  wmWants: "show" as const,
  wmFlags: [] as string[],
  wmZorder: 3 as number | "exclusive",
};

describe("o que fica fixo no jogo", () => {
  it("fica o widget que não some com o overlay fechado", () => {
    expect(staysInGame(widget)).toBe(true);
  });

  it("somem as janelas, o que está fechado e o que abre por tecla própria", () => {
    expect(staysInGame({ ...widget, wmFlags: ["invisible-on-blur"] })).toBe(
      false,
    );
    expect(staysInGame({ ...widget, wmFlags: ["hide-on-blur"] })).toBe(false);
    expect(staysInGame({ ...widget, wmWants: "hide" })).toBe(false);
    expect(staysInGame({ ...widget, wmZorder: "exclusive" })).toBe(false);
  });
});

describe("escondido só no jogo", () => {
  it("continua contando como fixo, para aparecer apagado ao arrumar a tela", () => {
    const off = { ...widget, wmFlags: [OFF_GAME_FLAG] };
    expect(isOffGame(off)).toBe(true);
    expect(isOffGame(widget)).toBe(false);
    expect(staysInGame(off)).toBe(true);
  });
});

describe("lugar do botão de trocar o HUD", () => {
  const own = { width: 40, height: 40 };
  const screen = { width: 1000, height: 600 };
  const box = (left: number, right: number, top = 550, bottom = 600) => ({
    left,
    right,
    top,
    bottom,
  });

  it("sem nada por perto, fica no canto com o respiro da tela", () => {
    expect(hudLeft(own, screen, 8, [])).toBe(8);
    expect(hudLeft(own, screen, 8, [box(0, 100, 0, 500)])).toBe(8);
  });

  it("anda para o lado do widget que está no canto, e do seguinte", () => {
    expect(hudLeft(own, screen, 0, [box(0, 100)])).toBe(106);
    expect(hudLeft(own, screen, 0, [box(120, 300), box(0, 100)])).toBe(306);
  });

  it("cabe no vão entre dois", () => {
    expect(hudLeft(own, screen, 0, [box(0, 100), box(200, 300)])).toBe(106);
  });

  it("com a linha cheia, volta para o canto", () => {
    expect(hudLeft(own, screen, 0, [box(0, 990)])).toBe(0);
  });
});
