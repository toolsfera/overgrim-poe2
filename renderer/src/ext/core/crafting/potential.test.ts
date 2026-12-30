import { describe, expect, it } from "vitest";
import type { BuildForFit } from "../build-checker/build-fit";
import type { CharacterSnapshot } from "../build-checker/types";
import { parseStatPriority } from "../build-plan/stat-priority";
import type { DiagnosisItem, DiagnosisMod } from "./item-diagnosis";
import type { ModTierData, TierMod } from "./mod-tiers";
import { itemPotential } from "./potential";

const tier = (
  gen: "prefix" | "suffix",
  group: string,
  text: string,
  level = 1,
): TierMod => ({
  id: `${group}${level}`,
  gen,
  group,
  level,
  stats: [],
  text,
  weightKey: ["belt"],
  weightVal: [1],
});
const tiers: ModTierData = {
  bases: { "Rawhide Belt": { type: "Belt", tags: ["belt"] } },
  mods: [
    tier("prefix", "Life", "+(10-20) to maximum Life"),
    tier("prefix", "Life", "+(40-60) to maximum Life", 30),
    tier("prefix", "Life", "+(90-110) to maximum Life", 60),
    tier("prefix", "Mana", "+(10-20) to maximum Mana"),
    tier("suffix", "Fire", "+(10-20)% to Fire Resistance"),
    tier("suffix", "Stun", "+(10-20) to Stun Threshold"),
  ],
};
const build: BuildForFit = {
  character: {
    level: 60,
    stats: {},
    skills: [],
  } as unknown as CharacterSnapshot,
  findings: [],
  gemTags: new Map(),
  priorities: [
    parseStatPriority(1, "# to maximum Life"),
    parseStatPriority(2, "#% to Fire Resistance"),
  ],
};
const mod = (gen: "prefix" | "suffix", ref: string): DiagnosisMod => ({
  label: ref,
  gen,
  fractured: false,
  desecrated: false,
  refs: [ref],
  group: ref,
});
const belt = (over: Partial<DiagnosisItem> = {}): DiagnosisItem => ({
  rarity: "magic",
  corrupted: false,
  mirrored: false,
  sanctified: false,
  base: "Rawhide Belt",
  itemLevel: 65,
  mods: [mod("suffix", "#% to Cold Resistance")],
  ...over,
});
const input = { build, tiers, candidate: [] };

describe("itemPotential", () => {
  it("enche os espaços com o que a build quer, num tier médio, e passa a atual", () => {
    expect(
      itemPotential({
        ...input,
        item: belt(),
        current: [{ text: "+20 to maximum Life" }],
      }),
    ).toEqual({
      level: "high",
      open: 5,
      total: 4,
      useful: 2,
      added: ["+(40-60) to maximum Life", "+(10-20)% to Fire Resistance"],
      beats: true,
    });
  });

  it("não promete nada quando nem o caso favorável passa a atual", () => {
    const result = itemPotential({
      ...input,
      item: belt(),
      current: [
        { text: "+150 to maximum Life" },
        { text: "+40% to Fire Resistance" },
      ],
    });
    expect(result).toMatchObject({ level: "low", beats: false });
  });

  it("o que não existe na base não esconde o ganho", () => {
    // Foco com um guia de escudo: vida e bloqueio não saem nele, e a resistência triplica.
    const wanted = [
      "# to maximum Life",
      "#% increased Block chance",
      "Pseudo +#% total Resistance",
      "#% to Chaos Resistance",
    ].map((text, i) => parseStatPriority(i + 1, text));
    const result = itemPotential({
      ...input,
      build: { ...build, priorities: wanted },
      tiers: {
        ...tiers,
        mods: ["Fire", "Cold", "Lightning"].map((element) =>
          tier("suffix", element, `+(16-20)% to ${element} Resistance`),
        ),
      },
      item: belt({ mods: [mod("prefix", "#% increased Energy Shield")] }),
      current: [{ text: "+17% to Fire Resistance" }],
    });
    expect(result).toMatchObject({ level: "high", beats: true });
  });

  it("não sugere um mod que a peça já tem, mesmo sem saber o tier dele", () => {
    const life = { ...mod("prefix", "# to maximum Life"), group: undefined };
    const result = itemPotential({ ...input, item: belt({ mods: [life] }) });
    expect(result?.added).toEqual(["+(10-20)% to Fire Resistance"]);
    expect(result).toMatchObject({ useful: 1, total: 3 });
  });

  it("some para peça cheia, corrompida, única ou com mod de lado desconhecido", () => {
    const full = ["prefix", "suffix"].flatMap((gen) =>
      [1, 2, 3].map((value) => mod(gen as "prefix", `${gen} ${value}`)),
    );

    for (const item of [
      belt({ rarity: "rare", mods: full }),
      belt({ corrupted: true }),
      belt({ rarity: "unique" }),
      belt({ mods: [{ ...mod("prefix", "x"), gen: undefined }] }),
    ]) {
      expect(itemPotential({ ...input, item, current: [] })).toBeUndefined();
    }
  });
});
