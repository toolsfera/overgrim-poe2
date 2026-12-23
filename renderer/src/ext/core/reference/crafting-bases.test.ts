import { describe, expect, it } from "vitest";
import {
  craftingBaseFilter,
  parseCommunityCraftingBases,
} from "./crafting-bases";

describe("bases de crafting da comunidade", () => {
  it("prioriza a recomendação principal e mantém o nível de item da fonte", () => {
    const result = parseCommunityCraftingBases(
      JSON.stringify({
        source: {
          name: "NeverSink Regular",
          version: "1.0.1a",
          url: "https://example.test/filter",
        },
        preferred: ["Vile Robe"],
        alternatives: ["Vile Robe", "Stellar Amulet"],
        itemLevel: 82,
      }),
    )._unsafeUnwrap();

    expect(result.itemLevel).toBe(82);
    expect(result.ranks.get("Vile Robe")).toBe("preferred");
    expect(result.ranks.get("Stellar Amulet")).toBe("alternative");
  });

  it("gera um bloco Show com nomes exatos, sem duplicar bases", () => {
    const filter = craftingBaseFilter(
      ["Vile Robe", "Falconer's Jacket", "Vile Robe"],
      81,
    );
    expect(filter).toContain('BaseType == "Falconer\'s Jacket" "Vile Robe"');
    expect(filter).toContain("ItemLevel >= 81");
    expect(filter).toContain("Corrupted False\n  Mirrored False");
    expect(filter).toContain("Rarity Normal Magic");
    expect(filter).not.toMatch(/^Hide/m);
  });

  it("ignora nomes inválidos e não gera uma regra sem seleção ou nível válido", () => {
    expect(craftingBaseFilter(['Robe"\nHide'], 82)).toBe("");
    expect(craftingBaseFilter(["Vile Robe"], 81.5)).toBe("");
    expect(craftingBaseFilter([], 82)).toBe("");
  });
});
