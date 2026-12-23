import { describe, expect, it } from "vitest";
import { buyQuery } from "./buy-query";

describe("buyQuery", () => {
  it("procura item empilhável e gema pelo tipo, só compra imediata", () => {
    const { query, sort } = buyQuery({ kind: "item", name: "Orb of Chance" });
    expect(query).toMatchObject({
      status: { option: "securable" },
      type: "Orb of Chance",
      filters: {},
    });
    expect(query).not.toHaveProperty("name");
    expect(sort).toEqual({ price: "asc" });
  });

  it("procura único pelo nome", () => {
    const { query } = buyQuery({ kind: "unique", name: "Temporalis" });
    expect(query).toMatchObject({
      name: "Temporalis",
      filters: { type_filters: { filters: { rarity: { option: "unique" } } } },
    });
    expect(query).not.toHaveProperty("type");
  });

  it("base de craft vem branca e no nível pedido", () => {
    const { query } = buyQuery({
      kind: "base",
      name: "Gold Circlet",
      itemLevel: 75,
    });
    expect(query.filters).toEqual({
      type_filters: {
        filters: { rarity: { option: "normal" }, ilvl: { min: 75 } },
      },
    });
  });
});
