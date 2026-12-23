import { expect, it } from "vitest";
import { screenEdges } from "./frame-edges";

const screen = { width: 2560, height: 1440 };
const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

it("só o lado que encosta na borda do monitor leva o ornamento do meio", () => {
  // Menu no canto, painel embaixo dele e uma janela na coluna da direita.
  expect(screenEdges(box(10, 10, 1120, 280), screen, 10)).toEqual({
    top: true,
    left: true,
    right: false,
    bottom: false,
  });
  expect(screenEdges(box(10, 286, 1980, 1430), screen, 10)).toEqual({
    top: false,
    left: true,
    right: false,
    bottom: true,
  });
  expect(screenEdges(box(1986, 700, 2550, 860), screen, 10)).toEqual({
    top: false,
    left: false,
    right: true,
    bottom: false,
  });
});

it("janela solta no meio da tela fica só com os cantos", () => {
  expect(
    Object.values(screenEdges(box(600, 400, 1200, 900), screen, 10)),
  ).toEqual([false, false, false, false]);
});
