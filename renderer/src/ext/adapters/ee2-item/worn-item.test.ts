import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { CRAFT_STEPS, SKILL_GEM } from "../../dev/showcase/samples";
import type { SnapshotItem } from "../../core/build-checker/types";
import { equipSlots, needsBothHands } from "./item-slot";
import { wornPieceFromText } from "./worn-item";

beforeAll(async () => {
  setupTests();
  await init("en");
});

const wearing = (...items: Array<[SnapshotItem["slot"], string]>) => ({
  items: items.map(([slot, baseType]) => ({ slot, baseType })),
});

describe("wornPieceFromText", () => {
  it("lê a peça com os mods em inglês, no formato do PoB", () => {
    const piece = wornPieceFromText(CRAFT_STEPS[0], wearing())!;
    expect(piece.slots).toEqual(["weapon1"]);
    expect(piece.clearsOffhand).toBe(false);
    expect(piece.item).toMatchObject({
      rarity: "rare",
      baseType: "Rattling Sceptre",
      itemLevel: 60,
    });
    expect(piece.item.mods).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^\+?44 to maximum Mana$/),
      ]),
    );
    expect(piece.item.mods!.join()).not.toContain("#");
  });

  it("recusa o que não se veste", () => {
    expect(wornPieceFromText(SKILL_GEM, wearing())).toBeNull();
  });
});

describe("lugares da peça", () => {
  it("anel tem dois lugares; arma, só quando há uma em cada mão", () => {
    expect(equipSlots("Ring", wearing())).toEqual(["ring1", "ring2"]);
    expect(
      equipSlots("Wand", wearing(["weapon2", "Rattling Sceptre"])),
    ).toEqual(["weapon1", "weapon2"]);
    expect(equipSlots("Wand", wearing())).toEqual(["weapon1"]);
  });

  it("cajado esvazia a outra mão; arco mantém a aljava", () => {
    const sceptre: [SnapshotItem["slot"], string] = [
      "weapon1",
      "Rattling Sceptre",
    ];
    expect(needsBothHands("Staff", wearing(sceptre))).toBe(true);
    expect(needsBothHands("Wand", wearing(sceptre))).toBe(false);
    expect(
      needsBothHands("Bow", wearing(["weapon2", "Broadhead Quiver"])),
    ).toBe(false);
  });
});
