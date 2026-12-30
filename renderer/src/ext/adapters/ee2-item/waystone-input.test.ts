import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { readFixture } from "../../test-support/fixtures";
import { isEvaluableWaystone, waystoneInputFromItem } from "./waystone-input";

const parse = (file: string) =>
  parseClipboard(readFixture(`items/en/waystones/${file}`))._unsafeUnwrap();

describe("waystoneInputFromItem", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("lê tier, propriedades e mods de um waystone raro", () => {
    const item = parse("rare-tier14-crit-projectiles.txt");
    expect(isEvaluableWaystone(item)).toBe(true);

    const input = waystoneInputFromItem(item);
    expect(input.tier).toBe(14);
    expect(input.properties).toEqual({
      packSize: 34,
      rareMonsters: 28,
      waystoneDropChance: 75,
      revives: 2,
    });
    expect(input.mods).toEqual(
      expect.arrayContaining([
        {
          statRef: "Monsters fire # additional Projectiles",
          roll: 2,
          label: "Monsters fire 2 additional Projectiles",
        },
        {
          statRef: "Monsters have #% increased Critical Hit Chance",
          roll: 293,
          label: "Monsters have 293% increased Critical Hit Chance",
        },
        {
          statRef: "Area has patches of Shocked Ground",
          roll: undefined,
          label: "Area has patches of Shocked Ground",
        },
      ]),
    );
  });

  it("lê todas as propriedades, incluindo efetividade dos monstros", () => {
    const input = waystoneInputFromItem(
      parse("rare-tier16-all-properties.txt"),
    );
    expect(input.properties).toMatchObject({
      itemRarity: 17,
      monsterRarity: 32,
      monsterEffectiveness: 45,
      revives: 0,
    });
    expect(input.mods.map((mod) => mod.statRef)).toEqual(
      expect.arrayContaining([
        "Monsters are Armoured",
        "Players are periodically Cursed with Temporal Chains",
        "Monsters have #% increased Ailment Threshold",
      ]),
    );
  });
});
