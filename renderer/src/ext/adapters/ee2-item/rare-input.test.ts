import { beforeAll, describe, expect, it } from "vitest";
import { parseClipboard } from "@/parser";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import {
  estimateRare,
  parseRareEstimateWeights,
} from "../../core/pricing/rare-estimate";
import { readPublicFile } from "../../test-support/fixtures";
import { hasModTiers, isEstimableRare, rareInputFromItem } from "./rare-input";

const RING = `Item Class: Rings
Rarity: Rare
Rapture Spiral
Ruby Ring
--------
Requirements:
Level: 60
--------
Item Level: 75
--------
{ Implicit Modifier }
+25(20-30)% to Fire Resistance (implicit)
--------
{ Prefix Modifier "Virile" (Tier: 1) — Life }
+120(110-130) to maximum Life
{ Suffix Modifier "of the Kaleidoscope" (Tier: 2) — Elemental, Resistance }
+35(31-35)% to all Elemental Resistances
`;

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("rareInputFromItem", () => {
  it("lê tier, tags e afixo dos mods explícitos", () => {
    const item = parseClipboard(RING)._unsafeUnwrap();
    expect(isEstimableRare(item)).toBe(true);
    expect(hasModTiers(item)).toBe(true);
    const input = rareInputFromItem(item);
    expect(input.canCraft).toBe(true);
    expect(input.slot).toBe("ring");
    expect(input.itemLevel).toBe(75);
    expect(input.mods).toEqual([
      {
        generation: "prefix",
        tier: 1,
        tags: ["Life"],
        label: "+120 to maximum Life",
      },
      {
        generation: "suffix",
        tier: 2,
        tags: ["Elemental", "Resistance"],
        label: "+35% to all Elemental Resistances",
      },
    ]);

    const weights = parseRareEstimateWeights(
      readPublicFile("ext-data/pricing/rare-estimate.json"),
    )._unsafeUnwrap();
    // 3×1 (vida T1) + 2×0,8 (res T2, peso do anel) + 4 afixos livres × 0,5
    expect(estimateRare(input, weights)).toMatchObject({
      score: 6.6,
      verdict: "check",
    });
  });

  it("mod 'reduced' mostra o valor como o jogo, sem sinal duplo", () => {
    const boots = `Item Class: Boots
Rarity: Rare
Blight Pace
Bladed Shoes
--------
Item Level: 80
--------
{ Suffix Modifier "of the Worthy" (Tier: 1) }
35% reduced Attribute Requirements
`;
    const input = rareInputFromItem(parseClipboard(boots)._unsafeUnwrap());
    expect(input.mods.map((mod) => mod.label)).toEqual([
      "35% reduced Attribute Requirements",
    ]);
  });

  it("sem cópia avançada não há tiers", () => {
    const plain = RING.split("\n")
      .filter((line) => !line.startsWith("{"))
      .join("\n");
    expect(hasModTiers(parseClipboard(plain)._unsafeUnwrap())).toBe(false);
  });

  it("normaliza tags em português para as chaves canônicas da estimativa", async () => {
    const { normalizeRareTags } = await import("./rare-input");
    expect(
      normalizeRareTags(["Gema", "Lacaio"], [
        {
          stat: { ref: "+# to Level of all Minion Skills" },
          translation: { string: "+# to Level of all Minion Skills" },
        },
      ] as never),
    ).toEqual(["gem", "minion"]);
    expect(
      normalizeRareTags(["Velocidade", "Lacaio"], [
        {
          stat: {
            ref: "Allies in your Presence have #% increased Attack Speed",
          },
          translation: {
            string: "Allies in your Presence have #% increased Attack Speed",
          },
        },
      ] as never),
    ).toEqual(["speed", "minion"]);
    expect(
      normalizeRareTags(["Dano", "Lacaio"], [
        {
          stat: { ref: "Allies in your Presence deal #% increased Damage" },
          translation: {
            string: "Allies in your Presence deal #% increased Damage",
          },
        },
      ] as never),
    ).toEqual(["damage", "minion"]);
    expect(
      normalizeRareTags(
        ["Vida", "Escudo de Energia", "Resistência"],
        [] as never,
      ),
    ).toEqual(["life", "energy shield", "resistance"]);
  });

  it("lê o texto do mod só quando nenhuma tag foi entendida", async () => {
    const { normalizeRareTags } = await import("./rare-input");
    const penetration = [
      {
        stat: { ref: "Damage Penetrates #% Fire Resistance" },
        translation: { string: "Damage Penetrates #% Fire Resistance" },
      },
    ] as never;
    expect(normalizeRareTags(["Damage", "Elemental"], penetration)).toEqual([
      "Damage",
      "Elemental",
    ]);
    expect(normalizeRareTags([], penetration)).toEqual([]);
    expect(
      normalizeRareTags([], [
        {
          stat: { ref: "+#% to Fire Resistance" },
          translation: { string: "+#% to Fire Resistance" },
        },
      ] as never),
    ).toEqual(["resistance", "elemental"]);
  });
});
