import { describe, expect, it } from "vitest";
import { itemPlace } from "./cursor-place";

// Pontos medidos num print do jogo em 2560 x 1440.
const at = (x: number, y: number) =>
  itemPlace({ x, y }, { width: 2560, height: 1440 });

describe("onde o item estava", () => {
  it("separa os dois anéis equipados", () => {
    expect(at(1971, 401)).toEqual({ kind: "worn", side: "left" });
    expect(at(2246, 401)).toEqual({ kind: "worn", side: "right" });
  });

  it("reconhece as armas, a armadura e o amuleto", () => {
    expect(at(1834, 296)).toEqual({ kind: "worn", side: "left" });
    expect(at(2109, 400)).toEqual({ kind: "worn", side: "middle" });
    expect(at(2246, 312)).toEqual({ kind: "worn", side: "right" });
  });

  it("mochila e baú estão fora do personagem", () => {
    expect(at(1796, 884)).toEqual({ kind: "loose" });
    expect(at(600, 500)).toEqual({ kind: "loose" });
  });

  it("não chuta no resto da tela nem no outro conjunto de armas", () => {
    expect(at(1450, 500)).toBeUndefined();
    expect(at(1720, 225)).toBeUndefined();
  });

  it("vale em outra resolução", () => {
    const small = (x: number, y: number) =>
      itemPlace({ x, y }, { width: 1920, height: 1080 });
    expect(small(1478, 301)).toEqual({ kind: "worn", side: "left" });
    expect(small(1347, 663)).toEqual({ kind: "loose" });
  });
});
