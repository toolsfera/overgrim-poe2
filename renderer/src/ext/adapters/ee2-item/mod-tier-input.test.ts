import { beforeAll, describe, expect, it } from "vitest";
import { ItemRarity, parseClipboard } from "@/parser";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseModTierData } from "../../core/crafting/mod-tiers";
import { readPublicFile } from "../../test-support/fixtures";
import { canShowModTiers, itemModTiers } from "./mod-tier-input";

const data = parseModTierData(
  readPublicFile("ext-data/crafting/mod-tiers.json"),
)._unsafeUnwrap();

const ROBE = `Item Class: Body Armours
Rarity: Rare
Doom Shell
Silk Robe
--------
Energy Shield: 40
--------
Item Level: 60
--------
{ Prefix Modifier "Robust" (Tier: 6) — Life }
+125(120-139) to maximum Life
{ Suffix Modifier "of the Furnace" (Tier: 3) — Elemental, Fire, Resistance }
+33(31-35)% to Fire Resistance
`;

const BOW = `Item Class: Bows
Rarity: Rare
Oblivion Strike
Rider Bow
--------
Item Level: 80
--------
{ Prefix Modifier "Shocking" (Tier: 5) — Damage, Elemental, Lightning, Attack }
Adds 3(1-4) to 70(63-82) Lightning Damage
{ Suffix Modifier "of Radiance" (Tier: 1) — Attack }
+57(41-60) to Accuracy Rating
15% increased Light Radius
`;

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("itemModTiers", () => {
  it("com a cópia avançada: tier, teto do nível e qualidade do roll", () => {
    const item = parseClipboard(ROBE)._unsafeUnwrap();
    expect(canShowModTiers(item)).toBe(true);
    const [life, fire] = itemModTiers(item, data)!;

    expect(life.gen).toBe("prefix");
    expect(life.report).toMatchObject({
      total: 13,
      rank: 6,
      bestRankAtLevel: 5,
      nextLevel: 60,
    });
    expect(life.report!.rollQuality).toBeCloseTo(5 / 19);

    // Resistência a fogo T6 (31-35) pede nível 60: é o teto deste item.
    expect(fire.gen).toBe("suffix");
    expect(fire.report).toMatchObject({ total: 8, rank: 3 });
    expect(fire.report!.bestRankAtLevel).toBe(3);
    expect(fire.report!.rollQuality).toBeCloseTo(0.5);
  });

  it("dano de dois números e mod híbrido na arma", () => {
    const [lightning, accuracy] = itemModTiers(
      parseClipboard(BOW)._unsafeUnwrap(),
      data,
    )!;
    // Faixas de dois números viram a média, como o EE2 lê: (1+63)/2 a (4+82)/2.
    expect(lightning.report).toMatchObject({
      total: 10,
      rank: 5,
      bestRankAtLevel: 2,
      nextLevel: 60,
    });
    expect(lightning.report?.current?.stats[0]).toMatchObject({
      min: 32,
      max: 43,
    });
    expect(accuracy.report?.rank).toBe(1);
    expect(accuracy.report?.total).toBeGreaterThan(1);
  });

  it("não vale para únicos", () => {
    const robe = parseClipboard(ROBE)._unsafeUnwrap();
    expect(canShowModTiers({ ...robe, rarity: ItemRarity.Unique })).toBe(false);
  });
});
