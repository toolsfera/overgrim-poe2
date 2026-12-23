import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseModTierData } from "./mod-tiers";
import type { JudgedMod } from "./item-diagnosis";
import { workshopVerdict } from "./workshop-verdict";
import { wornDiagnosis } from "./worn-diagnosis";

const data = parseModTierData(
  readFileSync("public/ext-data/crafting/mod-tiers.json", "utf8"),
)._unsafeUnwrap();
const read = (mods: string[]) =>
  wornDiagnosis({ rarity: "rare", mods, itemLevel: 82 }, "Face Mask", data, {
    slot: "helmet",
    qualityClass: "armour",
  }).mods;

describe("wornDiagnosis", () => {
  it("finds the side and the tier of each line", () => {
    expect(read(["+43% to Fire Resistance", "+170 to maximum Life"])).toEqual([
      expect.objectContaining({ gen: "prefix", rank: 1 }),
      expect.objectContaining({ gen: "suffix", rank: 1 }),
    ]);
  });

  it("reads a mod of two lines as one affix", () => {
    const mods = read([
      "41% increased Evasion and Energy Shield",
      "+45 to maximum Life",
    ]);
    expect(mods).toHaveLength(1);
    expect(mods[0]).toMatchObject({ gen: "prefix", rank: 1 });
  });

  it("keeps a line it does not know, without a side", () => {
    expect(read(["Grants something new"])).toEqual([
      expect.objectContaining({
        label: "Grants something new",
      }),
    ]);
    expect(read(["Grants something new"])[0].gen).toBeUndefined();
  });
});

describe("workshopVerdict", () => {
  const rare = {
    rarity: "rare" as const,
    corrupted: false,
    mirrored: false,
    sanctified: false,
  };
  const mod = (useful: boolean) =>
    ({ reasons: useful ? [{ kind: "priority" }] : [] }) as unknown as JudgedMod;
  const side = (used: number) => ({ used, max: 3 });
  const verdict = (flags: boolean[], hasBuild = true) =>
    workshopVerdict(
      rare,
      {
        mods: flags.map(mod),
        prefixes: side(Math.min(3, flags.length)),
        suffixes: side(Math.max(0, flags.length - 3)),
      },
      hasBuild,
    );

  it("says to replace a piece with almost nothing useful", () => {
    expect(verdict([true, false, false, false])).toBe("replace");
  });
  it("says to improve one with something to keep", () => {
    expect(verdict([true, true, false])).toBe("improve");
  });
  it("calls a full piece of useful mods done", () => {
    expect(verdict([true, true, true, true, true, false])).toBe("done");
  });
  it("does not judge without a build", () => {
    expect(verdict([true], false)).toBe("unknown");
  });
  it("knows a corrupted piece cannot change", () => {
    expect(
      workshopVerdict(
        { ...rare, corrupted: true },
        { mods: [], prefixes: side(0), suffixes: side(0) },
        true,
      ),
    ).toBe("locked");
  });
});
