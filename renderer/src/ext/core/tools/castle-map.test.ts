import { describe, expect, it } from "vitest";
import { castleMap, factionCounts } from "./castle-map";
import type { Castle } from "./public-market";

function castle(index: number, extra: Partial<Castle> = {}): Castle {
  return {
    index,
    block_x: index * 2 - 4,
    block_y: index,
    faction: "Karui",
    account: null,
    relative_strength: 1,
    commanders: 0,
    adjacent_castle_indices: [],
    flags: {},
    ...extra,
  };
}

describe("mapa dos castelos", () => {
  it("leva coordenadas negativas para dentro do quadro, com folga", () => {
    const map = castleMap([castle(0), castle(2)]);
    expect(map.nodes.map((node) => [node.x, node.y])).toEqual([
      [1, 1],
      [5, 3],
    ]);
    expect([map.width, map.height]).toEqual([6, 4]);
  });

  it("liga cada par de vizinhos uma vez e ignora quem não veio na lista", () => {
    const map = castleMap([
      castle(0, { adjacent_castle_indices: [1, 99, 0] }),
      castle(1, { adjacent_castle_indices: [0] }),
    ]);
    expect(
      map.edges.map((edge) => [edge.a.castle.index, edge.b.castle.index]),
    ).toEqual([[0, 1]]);
  });

  it("o castelo com mais comandantes é o maior, sem sumir com os pequenos", () => {
    const [small, big] = castleMap([
      castle(0, { commanders: 3 }),
      castle(1, { commanders: 15000 }),
    ]).nodes;
    expect(big.size).toBeGreaterThan(small.size);
    expect(small.size).toBeGreaterThan(big.size / 2);
  });

  it("sem castelos ou sem posição não quebra", () => {
    expect(castleMap([]).nodes).toEqual([]);
    expect(
      castleMap([castle(0, { block_x: undefined as never })]).nodes,
    ).toEqual([]);
  });

  it("conta por facção, da maior para a menor", () => {
    expect(
      factionCounts([
        castle(0),
        castle(1, { faction: "Maraketh" }),
        castle(2, { faction: "Maraketh" }),
      ]),
    ).toEqual([
      { faction: "Maraketh", count: 2 },
      { faction: "Karui", count: 1 },
    ]);
  });
});
