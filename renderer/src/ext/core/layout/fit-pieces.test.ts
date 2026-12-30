import { describe, expect, it } from "vitest";
import { fitPieces, wornFirst } from "./fit-pieces";

const slots = ["wand", "staff", "sceptre"].map((id) => ({
  id,
  art: `${id}.png`,
}));
const ids = (list: Array<{ id: string }>) => list.map(({ id }) => id);

describe("peças que a pessoa veste primeiro", () => {
  it("sem build, fica a ordem do guia", () => {
    expect(ids(wornFirst(slots, new Map()))).toEqual(ids(slots));
  });

  it("a que ela veste vem antes, com a arte do item dela", () => {
    const [first, ...rest] = wornFirst(
      slots,
      new Map([["sceptre", "meu-cetro.png"]]),
    );
    expect(first).toEqual({ id: "sceptre", art: "meu-cetro.png", worn: true });
    expect(ids(rest)).toEqual(["wand", "staff"]);
    expect(rest.every((slot) => !slot.worn)).toBe(true);
  });

  it("duas vestidas seguem a ordem do guia entre si", () => {
    const worn = new Map([
      ["sceptre", "a.png"],
      ["wand", "b.png"],
    ]);
    expect(ids(wornFirst(slots, worn))).toEqual(["wand", "sceptre", "staff"]);
  });
});

describe("peças que cabem à vista", () => {
  const group = (prefix: string, total: number, worn = 0) =>
    Array.from({ length: total }, (_, i) => ({
      id: `${prefix}${i + 1}`,
      worn: i < worn,
    }));
  const groups = [group("a", 5), group("b", 3, 1), group("c", 2, 2)];
  const faces = (room: number, ...selected: string[]) =>
    fitPieces(groups, room, selected).map(({ face }) => ids(face));

  it("com espaço para todas, nada vai para o painel", () => {
    const fitted = fitPieces(groups, 50, []);
    expect(fitted.every(({ rest }) => !rest.length)).toBe(true);
  });

  it("sem espaço, ficam as vestidas e uma de cada grupo", () => {
    expect(faces(0)).toEqual([["a1"], ["b1"], ["c1", "c2"]]);
  });

  it("divide o que sobra entre os grupos", () => {
    expect(faces(6)).toEqual([
      ["a1", "a2"],
      ["b1", "b2"],
      ["c1", "c2"],
    ]);
  });

  it("a escolhida no painel aparece sem mexer nas outras", () => {
    expect(faces(6, "a5")[0]).toEqual(["a1", "a5"]);
    expect(faces(6, "a2")[0]).toEqual(["a1", "a2"]);
  });

  it("não tira uma vestida para mostrar a escolhida", () => {
    expect(faces(0, "b3")[1]).toEqual(["b1", "b3"]);
  });

  it("com várias escolhidas, todas aparecem", () => {
    expect(faces(6, "a4", "a5")[0]).toEqual(["a1", "a4", "a5"]);
  });

  it("toda peça está à vista ou no painel, uma vez só", () => {
    for (const { face, rest } of fitPieces(groups, 7, ["a4", "a5"])) {
      expect(new Set(ids([...face, ...rest])).size).toBe(
        face.length + rest.length,
      );
    }
  });
});
