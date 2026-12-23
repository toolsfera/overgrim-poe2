import { expect, it } from "vitest";
import { stripBesideMenu } from "./beside-menu";

const screen = { width: 2560, height: 1440 };

it("vai do fim do menu à borda da tela, na altura dele", () => {
  const menu = { left: 0, right: 1100, top: 0, bottom: 282 };
  expect(stripBesideMenu(menu, screen)).toEqual({
    left: 1104,
    top: 0,
    width: 1452,
    height: 282,
  });
});

it("troca de lado com o menu à direita e desce quando não cabe do lado", () => {
  const right = { left: 1500, right: 2560, top: 10, bottom: 290 };
  expect(stripBesideMenu(right, screen)).toMatchObject({ left: 4, top: 10 });
  const wide = { left: 100, right: 2400, top: 0, bottom: 200 };
  expect(stripBesideMenu(wide, screen)).toMatchObject({ left: 4, top: 204 });
});

it("menu embaixo na tela não empurra a faixa para fora", () => {
  const low = { left: 0, right: 900, top: 1340, bottom: 1440 };
  expect(stripBesideMenu(low, screen).top).toBe(1240);
});
