import { describe, expect, it } from "vitest";
import { pobItemText } from "./pob-item-text";

describe("peça no texto do PoB", () => {
  it("raro tem nome e base, com os implícitos contados e o sinal que o PoB pede", () => {
    expect(
      pobItemText({
        rarity: "rare",
        name: "Doom Braid",
        baseType: "Stellar Amulet",
        itemLevel: 37,
        implicits: ["6 to all Attributes"],
        mods: [
          "14% to Fire Resistance",
          "19% increased Spell Damage",
          "16 to 21 Physical Thorns damage",
        ],
        corrupted: true,
      })?.split("\n"),
    ).toEqual([
      "Rarity: RARE",
      "Doom Braid",
      "Stellar Amulet",
      "Item Level: 37",
      "Quality: 0",
      "Implicits: 1",
      "+6 to all Attributes",
      "+14% to Fire Resistance",
      "19% increased Spell Damage",
      "16 to 21 Physical Thorns damage",
      "Corrupted",
    ]);
  });

  it("mágico só tem a base", () => {
    expect(
      pobItemText({ rarity: "magic", name: "x", baseType: "Ruby Ring" }),
    ).toBe("Rarity: MAGIC\nRuby Ring\nQuality: 0\nImplicits: 0");
  });

  it("perda continua com o sinal dela, e sem base não há peça", () => {
    expect(
      pobItemText({ baseType: "Ruby Ring", mods: ["-5% to Cold Resistance"] }),
    ).toContain("\n-5% to Cold Resistance");
    expect(pobItemText({ rarity: "rare", name: "x" })).toBeNull();
  });
});
