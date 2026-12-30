import { describe, expect, it } from "vitest";
import { itemPlace } from "./cursor-place";

/** Pontos medidos num print do jogo em 2560 x 1440. */
const entry = (posX: number, posY: number) =>
  itemPlace({ x: posX, y: posY }, { width: 2560, height: 1440 });

describe("onde o item estava", () => {
  it("separa os dois anéis equipados", () => {
    expect(entry(1971, 401)).toEqual({ kind: "worn", side: "left" });
    expect(entry(2246, 401)).toEqual({ kind: "worn", side: "right" });
  });

  it("reconhece as armas, a armadura e o amuleto", () => {
    expect(entry(1834, 296)).toEqual({ kind: "worn", side: "left" });
    expect(entry(2109, 400)).toEqual({ kind: "worn", side: "middle" });
    expect(entry(2246, 312)).toEqual({ kind: "worn", side: "right" });
  });

  it("mochila e baú estão fora do personagem", () => {
    expect(entry(1796, 884)).toEqual({ kind: "loose" });
    expect(entry(600, 500)).toEqual({ kind: "loose" });
  });

  it("não chuta no resto da tela nem no outro conjunto de armas", () => {
    expect(entry(1450, 500)).toBeUndefined();
    expect(entry(1720, 225)).toBeUndefined();
  });

  it("vale em outra resolução", () => {
    const small = (posX: number, posY: number) =>
      itemPlace({ x: posX, y: posY }, { width: 1920, height: 1080 });
    expect(small(1478, 301)).toEqual({ kind: "worn", side: "left" });
    expect(small(1347, 663)).toEqual({ kind: "loose" });
  });
});
