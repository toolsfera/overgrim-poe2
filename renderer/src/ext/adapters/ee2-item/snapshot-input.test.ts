import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { CRAFT_STEPS, SKILL_GEM } from "../../dev/showcase/samples";
import { diffItems, isSameItem } from "../../core/crafting/item-diff";
import { isSimpleCopy, snapshotFromText } from "./snapshot-input";

beforeAll(async () => {
  setupTests();
  await init("en");
});

const snapshots = () =>
  CRAFT_STEPS.map((text, index) => snapshotFromText(text, index)!);

describe("snapshotFromText", () => {
  it("lê raridade, nível, mods e valores do texto copiado", () => {
    const [first] = snapshots();
    expect(first).toMatchObject({
      rarity: "rare",
      itemLevel: 60,
      base: "Rattling Sceptre",
      corrupted: false,
    });
    expect(first.stats.map((stat) => [stat.label, stat.value])).toContainEqual([
      "+44 to maximum Mana",
      44,
    ]);
  });

  it("reconhece a mesma peça e a moeda de cada passo", () => {
    const steps = snapshots();
    const actions = steps.slice(1).map((step, i) => {
      expect(isSameItem(steps[i], step)).toBe(true);
      return diffItems(steps[i], step).action;
    });
    expect(actions).toEqual(["exalted", "chaos", "divine"]);
  });

  it("avisa quando a cópia é a simples, sem os mods", () => {
    expect(isSimpleCopy(CRAFT_STEPS[0])).toBe(false);
    expect(isSimpleCopy(CRAFT_STEPS[0].replace(/^\{.*\}\n/gm, ""))).toBe(true);
    expect(isSimpleCopy(SKILL_GEM)).toBe(false);
  });

  it("ignora o que não é peça de craft", () => {
    expect(snapshotFromText(SKILL_GEM, 0)).toBeNull();
  });
});
