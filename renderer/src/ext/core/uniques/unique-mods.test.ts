import { describe, expect, it } from "vitest";
import { parseUniqueMods } from "./unique-mods";

describe("parseUniqueMods", () => {
  it("lê implícitos, mods, variantes e origem", () => {
    const result = parseUniqueMods(
      JSON.stringify({
        uniques: [
          {
            name: "Darkness Enthroned",
            base: "Fine Belt",
            implicits: [{ text: "Has (1-3) Charm Slot" }],
            mods: [
              { text: "(50-100)% increased effect of Socketed Augment Items" },
              { text: "as though it was Boots", variant: "Boots" },
            ],
            league: "Rise of the Abyssal",
          },
          {
            name: "Atziri's Step",
            base: "Cinched Boots",
            mods: [{ text: "30% increased Movement Speed" }],
            source: "Drops from Atziri's Vault in Vaal Temple",
          },
        ],
      }),
    );

    if (result.isErr()) {
      throw new Error(JSON.stringify(result.error));
    }

    const belt = result.value.get("Darkness Enthroned");
    expect(belt?.implicits).toEqual([
      { text: "Has (1-3) Charm Slot", variant: null },
    ]);
    expect(belt?.mods[1]).toEqual({
      text: "as though it was Boots",
      variant: "Boots",
    });
    expect(result.value.get("Atziri's Step")).toMatchObject({
      implicits: [],
      source: "Drops from Atziri's Vault in Vaal Temple",
      league: null,
    });
  });

  it("aponta a linha sem texto", () => {
    const result = parseUniqueMods(
      JSON.stringify({ uniques: [{ name: "X", base: "Y", mods: [{}] }] }),
    );
    expect(result.isErr() && result.error).toMatchObject({
      path: "$.uniques[0].mods[0].text",
    });
  });
});
