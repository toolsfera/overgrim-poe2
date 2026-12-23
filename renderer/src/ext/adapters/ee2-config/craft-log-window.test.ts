import type { Widget } from "@/web/overlay/widgets";
import { craftLogWindow, withCraftLogWindow } from "./craft-log-window";

const menu: Widget = {
  wmId: 1,
  wmType: "menu",
  wmTitle: "",
  wmWants: "show",
  wmZorder: 1,
  wmFlags: [],
};
const old: Widget = { ...menu, wmId: 34, wmType: "ext-craft-log", wmZorder: 9 };

it("o widget solto vira a janela da tecla, com o mesmo id e sem cópias", () => {
  const out = withCraftLogWindow([old, menu, { ...old, wmId: 35 }]);
  expect(out).toEqual([menu, craftLogWindow(34)]);
  expect(withCraftLogWindow(out)).toEqual(out);
});

it("cria a janela em configs que não a tinham", () => {
  expect(withCraftLogWindow([menu])).toEqual([menu, craftLogWindow(2)]);
});
