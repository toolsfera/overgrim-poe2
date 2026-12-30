import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { basePools, modTheme, poolDefences, poolElement } from "./base-pools";
import { modsForBase } from "./mods-by-base";
import { parseModTierData } from "./mod-tiers";

const data = parseModTierData(
  readFileSync("public/ext-data/crafting/mod-tiers.json", "utf8"),
)._unsafeUnwrap();

describe("basePools", () => {
  it("turns the body armours into one group per kind of defence", () => {
    const pools = basePools(data, "Body Armour");
    const kinds = pools.flatMap((pool) => poolDefences(pool)?.join("+") ?? []);
    expect(kinds).toContain("armour");
    expect(kinds).toContain("evasion+energyShield");
    expect(pools.length).toBeLessThan(12);
  });

  it("only groups bases with the very same mods", () => {
    for (const itemClass of ["Boots", "Wand", "Staff", "Ring", "Spear"]) {
      for (const pool of basePools(data, itemClass)) {
        const keys = (base: string) => {
          const mods = modsForBase(data, base, 100);
          return [...mods.prefixes, ...mods.suffixes].map(
            (prefix) => prefix.key,
          );
        };
        const first = keys(pool.bases[0]);
        expect(keys(pool.bases.at(-1)!)).toEqual(first);
      }
    }
  });

  it("knows the element of a wand locked to one", () => {
    const pool = basePools(data, "Wand").find((pool) =>
      pool.bases.includes("Withered Wand"),
    )!;
    expect(poolElement(pool)).toBe("chaos");
  });
});

describe("modTheme", () => {
  it.each([
    ["+(10-20) to maximum Life", "life"],
    ["+(5-8) to Strength", "attributes"],
    ["+(10-15)% to Fire Resistance", "resistances"],
    ["Minions deal (10-20)% increased Damage", "minions"],
    ["(20-30)% increased Energy Shield", "defences"],
    ["Leeches (5-6)% of Physical Damage as Life", "damage"],
    ["Adds (1-2) to (3-4) Fire Damage", "damage"],
    ["(10-14)% increased Rarity of Items found", "other"],
  ])("%s → %s", (text, theme) => {
    expect(modTheme(text)).toBe(theme);
  });
});
