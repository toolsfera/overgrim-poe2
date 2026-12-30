import { readPublicFile } from "../../test-support/fixtures";
import { buildCatalog } from "./catalog";
import { parseFilter } from "./parse-filter";
import { applyStrictness } from "./strictness";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

describe("buildCatalog", () => {
  it("agrupa por seção e tipo, com título e bases", () => {
    const catalog = buildCatalog(soft);
    const currency = catalog.find((section) => section.code === "2600");
    expect(currency?.title).toBe("Currency - Regular Currency Tiering");
    const type = currency?.types.find((t) => t.type === "currency");
    const tier = type?.tiers.find((t) => t.tier === "s");
    expect(tier?.bases).toContain("Divine Orb");
    expect(tier?.visible).toBe(true);
    expect(tier?.visuals.minimapIcon).toEqual({
      size: 0,
      color: "Red",
      shape: "Star",
    });
  });

  it("marca o que o rigor escondeu ou comentou", () => {
    const tiers = buildCatalog(applyStrictness(soft, 6)).flatMap((section) =>
      section.types.flatMap((t) => t.tiers),
    );
    expect(tiers.some((t) => !t.visible && !t.disabled)).toBe(true);
    expect(tiers.some((t) => t.disabled)).toBe(true);
  });
});
