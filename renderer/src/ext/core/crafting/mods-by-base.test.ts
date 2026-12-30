import { describe, expect, it } from "vitest";
import type { ModTierData, TierMod } from "./mod-tiers";
import {
  bestAvailable,
  candidateCounts,
  itemClasses,
  modsForBase,
} from "./mods-by-base";

function mod(
  id: string,
  gen: "prefix" | "suffix",
  level: number,
  hash: number,
  tags: string[],
  max = level,
): TierMod {
  return {
    id,
    gen,
    group: id.replace(/\d+$/, ""),
    level,
    stats: [{ hash, min: 1, max }],
    text: `${id} text`,
    weightKey: [...tags, "default"],
    weightVal: [...tags.map(() => 1), 0],
  };
}

const DATA: ModTierData = {
  bases: {
    "Leather Boots": {
      type: "Boots",
      tags: ["dex_armour", "boots", "default"],
    },
    "Iron Ring": { type: "Ring", tags: ["ring", "default"] },
    "Gold Ring": { type: "Ring", tags: ["ring", "default"] },
  },
  mods: [
    mod("Life1", "prefix", 1, 10, ["boots", "ring"]),
    mod("Life2", "prefix", 30, 10, ["boots", "ring"]),
    mod("Life3", "prefix", 70, 10, ["boots", "ring"]),
    mod("Speed1", "prefix", 1, 20, ["boots"]),
    mod("Res1", "suffix", 1, 30, ["boots", "ring"]),
    mod("Res2", "suffix", 60, 30, ["boots", "ring"]),
    mod("RingOnly1", "suffix", 80, 40, ["ring"]),
  ],
};

describe("mods por base", () => {
  it("lista classes e bases em ordem", () => {
    expect([...itemClasses(DATA).entries()]).toEqual([
      ["Boots", ["Leather Boots"]],
      ["Ring", ["Gold Ring", "Iron Ring"]],
    ]);
  });

  it("agrupa tiers do melhor para o pior e conta o que cabe no nível", () => {
    const mods = modsForBase(DATA, "Leather Boots", 40);
    expect(
      mods.prefixes.map((prefix) => prefix.tiers.map((t) => t.id)),
    ).toEqual([["Life3", "Life2", "Life1"], ["Speed1"]]);
    expect(mods.prefixes.map((prefix) => prefix.available)).toEqual([2, 1]);
    expect(bestAvailable(mods.prefixes[0], 40)?.id).toBe("Life2");
    expect(mods.suffixes.map((suffix) => suffix.tiers.length)).toEqual([2]);
    expect(candidateCounts(mods)).toEqual({
      prefixes: 3,
      suffixes: 1,
      groupsPrefix: 2,
      groupsSuffix: 1,
    });
  });

  it("grupo sem tier no nível vai para o fim; base desconhecida fica vazia", () => {
    const ring = modsForBase(DATA, "Iron Ring", 50);
    expect(
      ring.suffixes.map((suffix) => [suffix.tiers[0].id, suffix.available]),
    ).toEqual([
      ["Res2", 1],
      ["RingOnly1", 0],
    ]);
    expect(modsForBase(DATA, "Nada", 50)).toEqual({
      prefixes: [],
      suffixes: [],
    });
  });
});
