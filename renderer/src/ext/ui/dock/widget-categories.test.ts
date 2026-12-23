import { describe, expect, it } from "vitest";
import { groupByCategory, widgetCategory } from "./widget-categories";

describe("categorias do menu de widgets", () => {
  it("agrupa na ordem das categorias e some com as vazias", () => {
    const types = ["timer", "ext-lore", "ext-build-checker", "ext-gems"];
    expect(groupByCategory(types, (t) => t)).toEqual([
      { category: "build", items: ["ext-build-checker", "ext-gems"] },
      { category: "campaign", items: ["ext-lore"] },
      { category: "tools", items: ["timer"] },
    ]);
  });

  it("Mods por Base vem logo depois de Bases, em qualquer ordem de abertura", () => {
    const order = (types: string[]) =>
      groupByCategory(types, (t) => t)[0].items;
    expect(order(["ext-mods-by-base", "ext-gems", "ext-bases"])).toEqual([
      "ext-gems",
      "ext-bases",
      "ext-mods-by-base",
    ]);
    expect(order(["ext-bases", "ext-gems", "ext-mods-by-base"])).toEqual([
      "ext-bases",
      "ext-mods-by-base",
      "ext-gems",
    ]);
    expect(order(["ext-mods-by-base", "ext-gems"])).toEqual([
      "ext-mods-by-base",
      "ext-gems",
    ]);
  });

  it("Essências, Runas e Presságios, nesta ordem", () => {
    const order = groupByCategory(
      ["ext-omens", "ext-augments", "ext-essences"],
      (t) => t,
    )[0].items;
    expect(order).toEqual(["ext-essences", "ext-augments", "ext-omens"]);
  });

  it("tipo desconhecido vai para ferramentas", () => {
    expect(widgetCategory("algo-novo")).toBe("tools");
  });
});
