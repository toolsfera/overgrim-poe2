import { describe, expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import {
  estimateRare,
  parseRareEstimateWeights,
  type RareModInput,
} from "./rare-estimate";

const weights = parseRareEstimateWeights(
  readPublicFile("ext-data/pricing/rare-estimate.json"),
)._unsafeUnwrap();

const mod = (
  generation: "prefix" | "suffix",
  tier: number | undefined,
  tags: string[],
  label = tags.join("/"),
): RareModInput => ({ generation, tier, tags, label });

describe("estimateRare", () => {
  it("item de tiers baixos e cheio vira vendor", () => {
    const estimate = estimateRare(
      {
        canCraft: true,
        mods: [
          mod("prefix", 7, ["Damage", "Elemental", "Lightning", "Attack"]),
          mod("prefix", 6, ["Life"]),
          mod("prefix", 5, ["Defences"]),
          mod("suffix", 8, ["Attribute"]),
          mod("suffix", 6, ["Resistance"]),
          mod("suffix", 9, ["Mana"]),
        ],
      },
      weights,
    );
    expect(estimate).toMatchObject({
      score: 0,
      verdict: "vendor",
      openPrefixes: 0,
      openSuffixes: 0,
    });
  });

  it("T1 de vida + T1 de velocidade com afixos livres é promissor", () => {
    const estimate = estimateRare(
      {
        canCraft: true,
        mods: [
          mod("prefix", 1, ["Life"], "+120 to maximum Life"),
          mod("suffix", 1, ["Speed"], "30% increased Movement Speed"),
        ],
      },
      weights,
    );
    // 3×1 + 3×1.2 + 4 afixos livres × 0.5
    expect(estimate.score).toBe(8.6);
    expect(estimate.verdict).toBe("promising");
    expect(estimate.reasons.map((reason) => reason.label)).toEqual([
      "30% increased Movement Speed",
      "+120 to maximum Life",
    ]);
  });

  it("afixos livres não contam em item corrompido", () => {
    const input = { canCraft: false, mods: [mod("prefix", 2, ["Life"])] };
    expect(estimateRare(input, weights).score).toBe(2);
    expect(estimateRare({ ...input, canCraft: true }, weights).score).toBe(4.5);
  });

  it("usa a tag mais valiosa e o peso padrão para tags desconhecidas", () => {
    expect(
      estimateRare(
        { canCraft: false, mods: [mod("suffix", 1, ["Attribute", "Speed"])] },
        weights,
      ).score,
    ).toBe(3.6);
    expect(
      estimateRare(
        { canCraft: false, mods: [mod("suffix", 1, ["Novidade"])] },
        weights,
      ).score,
    ).toBe(0.6);
    expect(
      estimateRare(
        { canCraft: false, mods: [mod("suffix", undefined, ["Life"])] },
        weights,
      ).score,
    ).toBe(0);
  });
});

describe("estimateRare por tipo de peça", () => {
  it("velocidade vale mais em botas do que no peso geral", () => {
    const speed = { canCraft: false, mods: [mod("suffix", 1, ["Speed"])] };
    expect(estimateRare({ ...speed, slot: "boots" }, weights).score).toBe(4.8);
    expect(estimateRare(speed, weights).score).toBe(3.6);
  });

  it("cetro de lacaios com +3 skills, velocidade e dano T4 não vira vendor", () => {
    const estimate = estimateRare(
      {
        canCraft: false,
        slot: "weapon-caster",
        mods: [
          mod(
            "prefix",
            2,
            ["Minion", "gem"],
            "+3 to Level of all Minion Skills",
          ),
          mod(
            "suffix",
            2,
            ["Minion", "Speed"],
            "12% increased Ally Attack Speed",
          ),
          mod("prefix", 4, ["Minion", "Damage"], "74% increased Ally Damage"),
        ],
      },
      weights,
    );
    expect(estimate.combos).toContain("sceptre-minion-gem");
    expect(estimate.combos).toContain("sceptre-minion-pair");
    expect(estimate.verdict).toBe("promising");
    // 2×1.6 (gem T2) + 2×1.4 (minion T2) + 0.5×1.4 (minion T4) + combos (2 + 1.5) = 10.2
    expect(estimate.score).toBe(10.2);
    expect(estimate.modScore).toBe(6.7);
    expect(estimate.comboScore).toBe(3.5);
    expect(estimate.craftScore).toBe(0);
    expect(estimate.zeroPointMods).toBe(0);
    expect(estimate.reasons[0]).toMatchObject({
      tier: 2,
      tierPoints: 2,
      tag: "gem",
      tagWeight: 1.6,
      points: 3.2,
    });
  });

  it("vida com duas resistências soma o bônus de combinação", () => {
    const estimate = estimateRare(
      {
        canCraft: false,
        slot: "helmet",
        mods: [
          mod("prefix", 3, ["Life"]),
          mod("suffix", 2, ["Elemental", "Fire", "Resistance"]),
          mod("suffix", 3, ["Elemental", "Cold", "Resistance"]),
        ],
      },
      weights,
    );
    expect(estimate.combos).toEqual(["life-res"]);
    // 1×1 (vida) + 2×0,7 + 1×0,7 (resistências no elmo) + 2 de bônus
    expect(estimate.score).toBe(5.1);
  });

  it("combinação não vale fora das peças dela nem com mods fracos", () => {
    const mods = [
      mod("prefix", 3, ["Life"]),
      mod("suffix", 2, ["Resistance"]),
      mod("suffix", 5, ["Resistance"]),
    ];
    expect(
      estimateRare({ canCraft: false, slot: "helmet", mods }, weights).combos,
    ).toEqual([]);
    expect(
      estimateRare(
        { canCraft: false, slot: "weapon-martial", mods: mods.slice(0, 2) },
        weights,
      ).combos,
    ).toEqual([]);
  });

  it("afixo livre vale menos em item de nível baixo", () => {
    const input = { canCraft: true, mods: [mod("prefix", 2, ["Life"])] };
    const high = estimateRare({ ...input, itemLevel: 82 }, weights);
    const low = estimateRare({ ...input, itemLevel: 60 }, weights);
    expect(high.score).toBe(4.5);
    expect(low.score).toBe(2.8);
    expect(low.lowItemLevel).toBe(true);
  });
});

describe("parseRareEstimateWeights", () => {
  it("recusa limiares invertidos e tags fora de minúsculas", () => {
    const base = JSON.parse(
      readPublicFile("ext-data/pricing/rare-estimate.json"),
    );
    expect(
      parseRareEstimateWeights(
        JSON.stringify({ ...base, verdict: { checkAt: 9, promisingAt: 1 } }),
      ).isErr(),
    ).toBe(true);
    expect(
      parseRareEstimateWeights(
        JSON.stringify({ ...base, tagWeights: { Life: 1 } }),
      ).isErr(),
    ).toBe(true);
  });
});
