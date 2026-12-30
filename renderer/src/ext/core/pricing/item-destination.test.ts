import { itemDestination, type DestinationInput } from "./item-destination";

const base: DestinationInput = {
  rarity: "rare",
  value: "low",
  quality: 0,
  sockets: 0,
  socketed: [],
  salvageClass: "armour",
};

describe("itemDestination", () => {
  it("item valioso vai para o trade; médio pede consulta de preço", () => {
    expect(itemDestination({ ...base, value: "high" }).kind).toBe("trade");
    expect(itemDestination({ ...base, value: "medium" }).kind).toBe(
      "check-price",
    );
  });

  it("raro sem valor e sem encaixe nem qualidade: desencantar (fragmentos de régio)", () => {
    expect(itemDestination(base)).toEqual({
      kind: "disenchant",
      yields: [{ kind: "regal-shard" }],
      lost: [],
    });
  });

  it("encaixe vira fragmento de artífice e avisa a runa perdida", () => {
    const destination = itemDestination({
      ...base,
      sockets: 2,
      socketed: ["Iron Rune"],
      quality: 12,
    });
    expect(destination.kind).toBe("salvage");
    expect(destination.yields).toEqual([
      { kind: "artificer-shard", count: 2 },
      { kind: "quality-currency", salvageClass: "armour", count: 2 },
    ]);
    expect(destination.lost).toEqual(["Iron Rune"]);
  });

  it("qualidade baixa sozinha não compensa a bancada", () => {
    expect(itemDestination({ ...base, quality: 5 }).kind).toBe("disenchant");
  });

  it("joia sem classe de bancada e com qualidade alta desencanta", () => {
    const destination = itemDestination({
      ...base,
      salvageClass: undefined,
      quality: 20,
    });
    expect(destination.kind).toBe("disenchant");
  });

  it("mágico rende transmutação, único rende acaso e normal só ouro", () => {
    expect(itemDestination({ ...base, rarity: "magic" }).yields).toEqual([
      { kind: "transmutation-shard" },
    ]);
    expect(itemDestination({ ...base, rarity: "unique" }).yields).toEqual([
      { kind: "chance-shard" },
    ]);
    expect(itemDestination({ ...base, rarity: "normal" }).kind).toBe("gold");
  });
});
