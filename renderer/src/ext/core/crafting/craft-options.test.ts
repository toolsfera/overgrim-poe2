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
  Object.fromEntries(
    craftOptions(value).map((option) => [option.id, option.block]),
  ) as Record<CraftOptionId, string | undefined>;

describe("craftOptions", () => {
  it("raro cheio: anular, caos, fratura e divina valem; exaltar e profanar não", () => {
    const record = blocks(
      item({
        mods: Array.from({ length: 6 }, () => mod()),
        quality: 0,
        qualityClass: "caster",
        slot: "sceptre" as DiagnosisItem["slot"],
      }),
    );
    expect(record.annul).toBeUndefined();
    expect(record.chaos).toBeUndefined();
    expect(record.fracture).toBeUndefined();
    expect(record.divine).toBeUndefined();
    expect(record.quality).toBeUndefined();
    expect(record.exalted).toBe("rare-full");
    expect(record.desecrate).toBe("rare-full");
    expect(record.transmute).toBe("needs-normal");
    expect(record.temple).toBe("needs-corrupted");
  });

  it("item normal: só transmutar, alquimia e o que não mexe em afixo", () => {
    const record = blocks(item({ rarity: "normal" }));
    expect(record.transmute).toBeUndefined();
    expect(record.alchemy).toBeUndefined();
    expect(record.vaal).toBeUndefined();
    expect(record.regal).toBe("needs-magic");
    expect(record.annul).toBe("needs-magic-or-rare");
    expect(record.divine).toBe("no-mods");
  });

  it("corrompido: tudo travado menos o Templo", () => {
    const options = craftOptions(item({ corrupted: true, mods: [mod()] }));
    expect(
      options.filter((option) => !option.block).map((option) => option.id),
    ).toEqual(["temple"]);
  });

  it("já fraturado e já profanado bloqueiam de novo", () => {
    const record = blocks(
      item({ mods: [mod({ fractured: true }), mod({ desecrated: true })] }),
    );
    expect(record.fracture).toBe("has-fractured");
    expect(record.desecrate).toBe("has-desecrated");
  });
});
