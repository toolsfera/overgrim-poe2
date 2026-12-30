import { describe, expect, it } from "vitest";
import {
  guideUpgradeQuery,
  listingQuery,
  topUpgradeStats,
  upgradeSteps,
} from "./guide-upgrade";

describe("guideUpgradeQuery", () => {
  it("mesmo tipo, nível do personagem, comprar imediatamente e 3 dos stats", () => {
    const body = guideUpgradeQuery({
      category: "weapon.sceptre",
      level: 70,
      stats: [
        { id: "explicit.a", rank: 1 },
        { id: "explicit.b", rank: 2 },
        { id: "explicit.c", rank: 3 },
        { id: "explicit.d", rank: 4 },
      ],
    });
    expect(body.query.status).toEqual({ option: "securable" });
    expect(body.query.stats).toEqual([
      {
        type: "count",
        value: { min: 3 },
        filters: [
          { id: "explicit.a" },
          { id: "explicit.b" },
          { id: "explicit.c" },
          { id: "explicit.d" },
        ],
      },
    ]);
    expect(body.query.filters.type_filters.filters).toEqual({
      category: { option: "weapon.sceptre" },
      rarity: { option: "nonunique" },
    });
    expect(body.query.filters.req_filters).toEqual({
      filters: { lvl: { max: 70 } },
    });
    expect(body.sort).toEqual({ price: "asc" });
  });

  it("com poucos stats, pede todos; sem stats, não filtra", () => {
    const two = guideUpgradeQuery({
      stats: [
        { id: "x", rank: 2 },
        { id: "y", rank: 1 },
      ],
    });
    expect(two.query.stats[0]).toMatchObject({ value: { min: 2 } });
    expect(two.query.filters.req_filters).toBeUndefined();
    expect(guideUpgradeQuery({ stats: [] }).query.stats).toEqual([
      { type: "and", filters: [] },
    ]);
  });
});

describe("topUpgradeStats", () => {
  it("os 6 mais importantes, sem repetir", () => {
    const stats = [7, 1, 3, 2, 5, 4, 6].map((rank) => ({
      id: rank === 3 ? "dup" : `s${rank}`,
      rank,
    }));
    stats.push({ id: "dup", rank: 8 });
    expect(topUpgradeStats(stats).map((stat) => stat.rank)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });
});

describe("guideUpgradeQuery base", () => {
  it("fixa a base quando ela concede habilidade", () => {
    const query = guideUpgradeQuery({
      baseType: "Rattling Sceptre",
      stats: [],
    });
    expect(query.query).toMatchObject({ type: "Rattling Sceptre" });
  });
  it("sem base, não manda type", () => {
    const query = guideUpgradeQuery({ stats: [] });
    expect("type" in query.query).toBe(false);
  });
});

describe("guideUpgradeQuery única", () => {
  it("busca a única do guia pelo nome, sem stats nem nível", () => {
    const query = guideUpgradeQuery({
      uniqueName: "Enfolding Dawn",
      category: "armour.chest",
      level: 35,
      stats: [{ id: "explicit.stat_1", rank: 1 }],
    });
    expect(query.query).toMatchObject({
      name: "Enfolding Dawn",
      stats: [{ type: "and", filters: [] }],
      filters: {
        type_filters: {
          filters: {
            category: { option: "armour.chest" },
            rarity: { option: "unique" },
          },
        },
      },
    });
    expect(query.query.filters.req_filters).toBeUndefined();
  });
});

describe("guideUpgradeQuery exigência", () => {
  const stats = [1, 2, 3, 4, 5].map((rank) => ({ id: `s${rank}`, rank }));
  it("strict: o nº 1 obrigatório e mais 3 dos outros", () => {
    const query = guideUpgradeQuery({ stats }, "strict");
    expect(query.query.stats).toEqual([
      { type: "and", filters: [{ id: "s1" }] },
      {
        type: "count",
        value: { min: 3 },
        filters: [{ id: "s2" }, { id: "s3" }, { id: "s4" }, { id: "s5" }],
      },
    ]);
  });
  it("medium: o nº 1 e mais 2", () => {
    const query = guideUpgradeQuery({ stats }, "medium");
    expect(query.query.stats[1]).toMatchObject({ value: { min: 2 } });
  });
  it("poucos stats: só a busca solta", () => {
    expect(upgradeSteps(2)).toEqual(["loose"]);
    expect(upgradeSteps(5)).toEqual(["strict", "medium", "loose"]);
  });
});

it("busca do anúncio de um vendedor só", () => {
  const { filters } = listingQuery({
    category: "armour.gloves",
    account: "Alguem#1234",
    itemLevel: 17,
  }).query;
  expect(filters).toEqual({
    type_filters: {
      filters: {
        category: { option: "armour.gloves" },
        ilvl: { min: 17, max: 17 },
      },
    },
    trade_filters: { filters: { account: { input: "Alguem#1234" } } },
  });
});
