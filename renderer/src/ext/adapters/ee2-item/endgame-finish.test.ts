import { describe, expect, it } from "vitest";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { endgameFinishPlan } from "./endgame-finish";

function makeItem(overrides: Partial<ParsedItem>): ParsedItem {
  return {
    rarity: ItemRarity.Rare,
    category: ItemCategory.Gloves,
    isCorrupted: false,
    isMirrored: false,
    isUnmodifiable: false,
    quality: 0,
    newMods: [],
    ...overrides,
  } as unknown as ParsedItem;
}

describe("endgameFinishPlan", () => {
  it("bloqueia passos quando o item já está corrompido ou espelhado", () => {
    expect(endgameFinishPlan(makeItem({ isCorrupted: {} }))).toEqual({
      locked: true,
      steps: [],
    });
    expect(endgameFinishPlan(makeItem({ isMirrored: true }))).toEqual({
      locked: true,
      steps: [],
    });
  });

  it("sugere qualidade, sockets, profanação e Vaal para raro aberto", () => {
    const plan = endgameFinishPlan(
      makeItem({
        category: ItemCategory.BodyArmour,
        quality: 10,
        augmentSockets: {
          augments: [null],
          used: 0,
        } as unknown as ParsedItem["augmentSockets"],
      }),
    );
    expect(plan.locked).toBe(false);
    expect(plan.steps.map((step) => step.kind)).toEqual([
      "quality",
      "sockets",
      "desecrate",
      "vaal",
    ]);
    expect(plan.steps.at(-1)?.risky).toBe(true);
  });

  it("inclui catalisadores e unção para amuleto sem qualidade", () => {
    const plan = endgameFinishPlan(
      makeItem({
        category: ItemCategory.Amulet,
        quality: 0,
      }),
    );
    expect(plan.steps.map((step) => step.kind)).toEqual([
      "catalysts",
      "anoint",
      "desecrate",
      "vaal",
    ]);
  });

  it("omite qualidade e sockets quando já completos, mantendo Vaal", () => {
    const plan = endgameFinishPlan(
      makeItem({
        category: ItemCategory.Gloves,
        quality: 20,
        augmentSockets: {
          augments: [{ refName: "Iron Rune" }],
          used: 1,
        } as unknown as ParsedItem["augmentSockets"],
      }),
    );
    expect(plan.steps.map((step) => step.kind)).toEqual(["desecrate", "vaal"]);
  });
});
