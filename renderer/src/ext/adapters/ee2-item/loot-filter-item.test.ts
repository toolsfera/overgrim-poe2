import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { readFixture } from "../../test-support/fixtures";
import { toFilterItem } from "./loot-filter-item";

async function parse(lang: "en" | "pt", file: string, area = 83) {
  await init(lang);
  const item = parseClipboard(
    readFixture(`items/${lang}/loot-filter/${file}`),
  )._unsafeUnwrap();
  return toFilterItem(item, area);
}

describe("toFilterItem", () => {
  beforeAll(() => setupTests());

  it("waystone EN e PT dão o mesmo item", async () => {
    const en = await parse("en", "waystone-tier15-normal.txt");
    const pt = await parse("pt", "waystone-tier15-normal.txt");
    expect(en).toMatchObject({
      itemClass: "Waystones",
      baseType: "Waystone (Tier 15)",
      rarity: "Normal",
      areaLevel: 83,
      itemLevel: 80,
      waystoneTier: 15,
    });
    expect(pt).toMatchObject({
      baseType: "Waystone (Tier 15)",
      rarity: "Normal",
    });
    expect(pt?.waystoneTier).toBe(en?.waystoneTier);
    expect(pt?.itemClass).toBe("Waystones");
  });

  it("moeda empilhada EN e PT usam o nome em inglês", async () => {
    const en = await parse("en", "currency-orb-of-alchemy.txt");
    const pt = await parse("pt", "currency-orb-of-alchemy.txt");
    expect(en).toMatchObject({
      itemClass: "Stackable Currency",
      baseType: "Orb of Alchemy",
      stackSize: 3,
    });
    expect(pt).toEqual(en);
  });

  it("base de arma corrompida, com qualidade e tamanho", async () => {
    const en = await parse("en", "bow-ironwood-shortbow-corrupted.txt");
    const pt = await parse("pt", "bow-ironwood-shortbow-corrupted.txt");
    expect(en).toMatchObject({
      itemClass: "Bows",
      baseType: "Ironwood Shortbow",
      rarity: "Normal",
      itemLevel: 25,
      quality: 10,
      corrupted: true,
      width: 2,
      height: 4,
    });
    expect(pt).toEqual(en);
  });
});
