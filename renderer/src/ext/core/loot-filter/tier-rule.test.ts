import { readPublicFile } from "../../test-support/fixtures";
import { buildCatalog } from "./catalog";
import { parseFilter } from "./parse-filter";
import { applyStrictness } from "./strictness";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));
const ruleOf = (doc: typeof soft, type: string, tier: string) =>
  buildCatalog(doc)
    .flatMap((section) => section.types)
    .filter((t) => t.type === type)
    .flatMap((t) => t.tiers)
    .find((t) => t.tier === tier)?.rule;

describe("tierRule", () => {
  it("diferencia as duas regras do pergaminho pela área", () => {
    const base = { bases: ["Scroll of Wisdom"], rarities: [], flags: [] };
    expect(ruleOf(soft, "currency->leveling", "wisdomstart")).toMatchObject({
      ...base,
      ranges: { area: { max: 17 } },
    });
    expect(ruleOf(soft, "currency->leveling", "wisdom")).toMatchObject({
      ...base,
      ranges: { area: { max: 64 } },
    });
  });

  it("continua dizendo o que é uma regra que o rigor desligou", () => {
    expect(
      ruleOf(applyStrictness(soft, 5), "currency->leveling", "wisdom")?.bases,
    ).toEqual(["Scroll of Wisdom"]);
  });

  it("junta os limites, a raridade e o que só muda a aparência", () => {
    expect(ruleOf(soft, "endgame->charms", "earlymappingcharms")).toMatchObject(
      {
        rarities: ["Normal", "Magic"],
        ranges: { area: { min: 65, max: 70 } },
      },
    );
    expect(ruleOf(soft, "decorators->rareeg", "corruptedrares")).toMatchObject({
      rarities: ["Rare"],
      flags: ["corrupted", "decorator"],
    });
  });
});
