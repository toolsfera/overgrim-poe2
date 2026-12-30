import { describe, expect, it } from "vitest";
import {
  removeGameSearch,
  repeatedHotkeys,
  saveGameSearch,
  setGameSearchHotkey,
} from "./saved-searches";

describe("buscas do jogo salvas", () => {
  it("nome repetido substitui no lugar e mantém o atalho; vazio não entra", () => {
    let list = saveGameSearch([], { name: " Botas ", text: " a " });
    list = saveGameSearch(list, { name: "Pedras", text: "b" });
    list = setGameSearchHotkey(list, "Botas", "Ctrl + 1");
    list = saveGameSearch(list, {
      name: "Botas",
      text: "c",
      terms: [{ kind: "text", role: "all", value: "c" }],
    });
    expect(list).toEqual([
      {
        name: "Botas",
        text: "c",
        hotkey: "Ctrl + 1",
        terms: [{ kind: "text", role: "all", value: "c" }],
      },
      { name: "Pedras", text: "b", hotkey: null },
    ]);
    expect(saveGameSearch(list, { name: "", text: "x" })).toBe(list);
    expect(
      removeGameSearch(list, "Botas").map((search) => search.name),
    ).toEqual(["Pedras"]);
  });

  it("aponta atalhos repetidos", () => {
    let list = saveGameSearch([], { name: "a", text: "a" });
    list = saveGameSearch(list, { name: "b", text: "b" });
    list = saveGameSearch(list, { name: "c", text: "c" });
    list = setGameSearchHotkey(list, "a", "F2");
    list = setGameSearchHotkey(list, "c", "F2");
    list = setGameSearchHotkey(list, "b", "F3");
    expect([...repeatedHotkeys(list)]).toEqual(["F2"]);
  });
});
