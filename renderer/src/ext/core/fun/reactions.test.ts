import { describe, expect, it } from "vitest";
import {
  estimateRare,
  type RareEstimateInput,
  type RareEstimateWeights,
  type RareModInput,
} from "../pricing/rare-estimate";
import { pickReaction } from "./reactions";

const WEIGHTS: RareEstimateWeights = {
  patch: "test",
  tierPoints: { 1: 3, 2: 2, 3: 1 },
  defaultTagWeight: 0.2,
  tagWeights: {
    speed: 1.2,
    life: 1,
    defences: 0.7,
    resistance: 0.6,
    mana: 0.3,
  },
  slotTagWeights: {},
  openAffixPoints: 0.5,
  openAffixMinItemLevel: 75,
  lowItemLevelAffixFactor: 0.3,
  maxAffixesPerType: 3,
  combos: [],
  comboMaxTier: 3,
  verdict: { checkAt: 4, promisingAt: 8 },
};

const mod = (
  label: string,
  tier: number,
  tags: string[],
  generation: RareModInput["generation"],
): RareModInput => ({ label, tier, tags, generation });

const rareModInput = mod(
  "30% increased Movement Speed",
  1,
  ["speed"],
  "prefix",
);
const evasionMod = mod(
  "26% increased Evasion and Energy Shield",
  1,
  ["defences"],
  "prefix",
);
const COLD = mod("+38% to Cold Resistance", 1, ["resistance"], "suffix");
const LIGHT = mod("+40% to Lightning Resistance", 1, ["resistance"], "suffix");
const MANA = mod("+67 to maximum Mana", 2, ["mana"], "prefix");
const ATTR = mod("35% reduced Attribute Requirements", 1, [], "suffix");
const LIFE = mod("+120 to maximum Life", 1, ["life"], "prefix");

function react(mods: RareModInput[], canCraft = true) {
  const input: RareEstimateInput = { mods, canCraft };
  return pickReaction(input, estimateRare(input, WEIGHTS), WEIGHTS);
}

describe("pickReaction", () => {
  it("quase perfeito: aponta o mod inútil de tag menos útil", () => {
    const reaction = react([rareModInput, evasionMod, MANA, ATTR, COLD, LIGHT]);
    expect(reaction).toMatchObject({
      kind: "almost-perfect",
      best: rareModInput.label,
      dud: ATTR.label,
    });
  });

  it("perfeito: nenhum mod fraco", () => {
    expect(react([rareModInput, LIFE, evasionMod, COLD, LIGHT])?.kind).toBe(
      "perfect",
    );
  });

  it("corrompido com afixo livre e mods bons", () => {
    expect(
      react([rareModInput, LIFE, evasionMod, COLD, LIGHT], false)?.kind,
    ).toBe("bricked");
  });

  it("lixo: nada bom e nota de vendor", () => {
    const junk = [
      mod("+5 to maximum Mana", 4, ["mana"], "prefix"),
      mod("+8% to Cold Resistance", 5, ["resistance"], "suffix"),
      mod("5% reduced Attribute Requirements", 4, [], "suffix"),
      mod("+10 to Strength", 5, ["attribute"], "suffix"),
      mod("+12 to Accuracy Rating", 6, ["attack"], "prefix"),
    ];
    expect(react(junk)?.kind).toBe("trash");
  });

  it("sem reação para item com poucos mods ou mediano", () => {
    expect(react([rareModInput, LIFE])).toBeNull();
    expect(
      react([
        rareModInput,
        MANA,
        ATTR,
        mod("+10 to Strength", 5, [], "suffix"),
        COLD,
      ]),
    ).toBeNull();
  });

  it("a legenda escolhida é estável para a mesma peça", () => {
    const reaction = react([rareModInput, evasionMod, MANA, ATTR, COLD, LIGHT]);
    const right = react([rareModInput, evasionMod, MANA, ATTR, COLD, LIGHT]);
    expect(reaction?.variant).toBe(right?.variant);
    expect(reaction?.variant).toBeGreaterThanOrEqual(0);
    expect(reaction?.variant).toBeLessThan(3);
  });
});
