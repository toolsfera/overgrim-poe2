import { describe, expect, it } from "vitest";
import { craftOptions, type CraftOptionId } from "./craft-options";
import type { DiagnosisItem, DiagnosisMod } from "./item-diagnosis";

const mod = (extra: Partial<DiagnosisMod> = {}): DiagnosisMod => ({
  label: "mod",
  gen: "prefix",
  fractured: false,
  desecrated: false,
  refs: [],
  ...extra,
});
const item = (extra: Partial<DiagnosisItem>): DiagnosisItem => ({
  rarity: "rare",
  corrupted: false,
  mirrored: false,
  sanctified: false,
  mods: [],
  ...extra,
});
const blocks = (value: DiagnosisItem) =>
  Object.fromEntries(craftOptions(value).map((o) => [o.id, o.block])) as Record<
    CraftOptionId,
    string | undefined
  >;

describe("craftOptions", () => {
  it("raro cheio: anular, caos, fratura e divina valem; exaltar e profanar não", () => {
    const b = blocks(
      item({
        mods: Array.from({ length: 6 }, () => mod()),
        quality: 0,
        qualityClass: "caster",
        slot: "sceptre" as DiagnosisItem["slot"],
      }),
    );
    expect(b.annul).toBeUndefined();
    expect(b.chaos).toBeUndefined();
    expect(b.fracture).toBeUndefined();
    expect(b.divine).toBeUndefined();
    expect(b.quality).toBeUndefined();
    expect(b.exalted).toBe("rare-full");
    expect(b.desecrate).toBe("rare-full");
    expect(b.transmute).toBe("needs-normal");
    expect(b.temple).toBe("needs-corrupted");
  });

  it("item normal: só transmutar, alquimia e o que não mexe em afixo", () => {
    const b = blocks(item({ rarity: "normal" }));
    expect(b.transmute).toBeUndefined();
    expect(b.alchemy).toBeUndefined();
    expect(b.vaal).toBeUndefined();
    expect(b.regal).toBe("needs-magic");
    expect(b.annul).toBe("needs-magic-or-rare");
    expect(b.divine).toBe("no-mods");
  });

  it("corrompido: tudo travado menos o Templo", () => {
    const options = craftOptions(item({ corrupted: true, mods: [mod()] }));
    expect(options.filter((o) => !o.block).map((o) => o.id)).toEqual([
      "temple",
    ]);
  });

  it("já fraturado e já profanado bloqueiam de novo", () => {
    const b = blocks(
      item({ mods: [mod({ fractured: true }), mod({ desecrated: true })] }),
    );
    expect(b.fracture).toBe("has-fractured");
    expect(b.desecrate).toBe("has-desecrated");
  });
});
