import { describe, expect, it } from "vitest";
import { dockSpace, topRow, type DockSpaceInput } from "./dock-space";

const screen = { width: 2560, height: 1440 };
const base: DockSpaceInput = {
  side: "left",
  screen,
  minWidth: 1000,
  menuBottom: 132,
  windows: [],
  band: 0,
};
const box = (left: number, top: number, width = 400, height = 300) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe("espaço do painel de abas", () => {
  it("sem janela solta, vai de ponta a ponta", () => {
    expect(dockSpace(base)).toEqual({ left: 0, width: 2560, top: 138 });
    expect(dockSpace({ ...base, side: "right", menuBottom: 0 })).toEqual({
      left: 0,
      width: 2560,
      top: 0,
    });
  });

  it("deixa só a coluna que as janelas soltas pedem, onde quer que estejam", () => {
    const windows = [box(1800, 900), box(600, 500, 560)];
    expect(dockSpace({ ...base, windows })).toMatchObject({
      left: 0,
      width: 2560 - 566,
    });
    expect(dockSpace({ ...base, side: "right", windows })).toMatchObject({
      left: 566,
      width: 2560 - 566,
    });
  });

  it("sem altura para todas numa coluna, abre outra", () => {
    const windows = [box(0, 400, 400, 900), box(0, 400, 300, 900)];
    expect(dockSpace({ ...base, windows }).width).toBe(2560 - 406 - 306);
  });

  it("janela na fileira do menu empurra o painel para baixo, sem tirar largura", () => {
    const windows = [box(2100, 0, 450, 260)];
    expect(dockSpace({ ...base, windows })).toEqual({
      left: 0,
      width: 2560,
      top: 266,
    });
  });

  it("a faixa fica em cima do painel, ou na coluna quando há uma", () => {
    expect(dockSpace({ ...base, band: 200 })).toMatchObject({
      width: 2560,
      top: 214,
    });
    expect(dockSpace({ ...base, band: 900 }).top).toBe(438);
    const windows = [box(1800, 900)];
    expect(dockSpace({ ...base, band: 200, windows }).top).toBe(138);
  });

  it("não fica menor que a aba mais larga nem maior que a tela", () => {
    const windows = [box(100, 500, 2000)];
    expect(dockSpace({ ...base, windows }).width).toBe(1000);
    expect(
      dockSpace({ ...base, screen: { width: 900, height: 700 } }).width,
    ).toBe(900);
  });
});

describe("janelas na fileira do menu", () => {
  const area = { left: 736, right: 2560 };
  const size = (width: number, height: number) => ({ width, height });

  it("empilha no canto oposto ao menu, a mais larga em cima", () => {
    expect(
      topRow([size(300, 100), size(450, 160)], area, "left", screen, true),
    ).toEqual([
      { left: 2110, top: 166 },
      { left: 2110, top: 0 },
    ]);
    expect(topRow([size(450, 160)], area, "right", screen, true)).toEqual([
      { left: 736, top: 0 },
    ]);
  });

  it("abre outra coluna quando a altura acaba", () => {
    expect(
      topRow([size(450, 300), size(300, 200)], area, "left", screen, false),
    ).toEqual([
      { left: 2110, top: 0 },
      { left: 1804, top: 0 },
    ]);
  });

  it("desiste se uma é alta demais ou se falta largura", () => {
    expect(topRow([size(300, 500)], area, "left", screen, false)).toBeNull();
    expect(topRow([size(1500, 200)], area, "left", screen, true)).toBeNull();
  });
});
