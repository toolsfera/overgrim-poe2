import { expect, it } from "vitest";
import { placeCallout } from "./callout";

const screen = { width: 1920, height: 1080 };
const card = { width: 400, height: 200 };

it("sem destaque, fica no meio da tela", () => {
  expect(placeCallout(null, card, screen)).toEqual({ left: 760, top: 440 });
});

it("prefere embaixo e não passa da borda", () => {
  const menu = { left: 0, top: 0, right: 100, bottom: 150 };
  expect(placeCallout(menu, card, screen)).toEqual({ left: 12, top: 166 });
});

it("vai para o lado de um painel da altura da tela", () => {
  const dock = { left: 10, top: 60, right: 700, bottom: 1020 };
  expect(placeCallout(dock, card, screen)).toEqual({ left: 716, top: 440 });
  const right = { left: 1200, top: 60, right: 1910, bottom: 1020 };
  expect(placeCallout(right, card, screen).left).toBe(784);
});

it("sobe quando o destaque está no rodapé", () => {
  const bar = { left: 600, top: 1040, right: 1300, bottom: 1070 };
  expect(placeCallout(bar, card, screen).top).toBe(824);
});
