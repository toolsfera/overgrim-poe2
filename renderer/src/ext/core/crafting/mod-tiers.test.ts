import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parseModTierData,
  spawnWeight,
  tierLadder,
  tierReport,
  type TierMod,
} from "./mod-tiers";

const data = parseModTierData(
  readFileSync(
    new URL(
      "../../../../public/ext-data/crafting/mod-tiers.json",
      import.meta.url,
    ),
    "utf8",
  ),
)._unsafeUnwrap();

const LIFE = { gen: "prefix" as const, hashes: [3299347043] };
const tagsOf = (base: string) => new Set(data.bases[base].tags);

describe("tierLadder com os dados do PoB", () => {
  it("tem mais tiers de vida no peitoral que no anel", () => {
    const body = tierLadder(data, LIFE, tagsOf("Silk Robe"));
    const ring = tierLadder(data, LIFE, tagsOf("Iron Ring"));
    expect(body.length).toBe(13);
    expect(ring.length).toBeLessThan(body.length);
    // O primeiro é o melhor: o que pede o maior nível de item.
    expect(body[0].level).toBeGreaterThan(body[1].level);
  });

  it("não lista mods que não rolam na peça", () => {
    const speed = { gen: "prefix" as const, hashes: [2250533757] };
    const bootsBase = Object.keys(data.bases).find(
      (name) => data.bases[name].type === "Boots",
    )!;
    expect(tierLadder(data, speed, tagsOf("Silk Robe"))).toEqual([]);
    expect(tierLadder(data, speed, tagsOf(bootsBase)).length).toBeGreaterThan(
      3,
    );
  });
});

describe("tierReport", () => {
  const body = tierLadder(data, LIFE, tagsOf("Silk Robe"));

  it("acha o tier pela faixa e diz o teto do nível do item", () => {
    const report = tierReport(body, { value: 125, min: 120, max: 139 }, 60)!;
    expect(report.total).toBe(13);
    expect(report.rank).toBe(6);
    expect(report.current?.stats[0]).toMatchObject({ min: 120, max: 139 });
    // Com nível 60 o melhor possível é o tier que pede 60.
    expect(report.bestRankAtLevel).toBe(5);
    expect(body[report.bestRankAtLevel! - 1].level).toBe(60);
    expect(report.nextLevel).toBe(60);
    expect(report.rollQuality).toBeCloseTo(5 / 19);
  });

  it("usa o tier do jogo ou o valor quando não há faixa", () => {
    expect(tierReport(body, { gameTier: 3 }, 82)?.rank).toBe(3);
    expect(tierReport(body, { value: 210 }, 82)?.rank).toBe(2);
    expect(tierReport(body, { value: 5000 }, 82)?.rank).toBeUndefined();
  });

  it("em mods com dois stats usa o stat do valor lido", () => {
    const base = Object.keys(data.bases).find((name) =>
      data.bases[name].tags.includes("str_dex_armour"),
    )!;
    // +# to Armour (3484657501) / +# to Evasion Rating (53045048)
    const ladder = tierLadder(
      data,
      { gen: "prefix", hashes: [3484657501, 53045048] },
      tagsOf(base),
    );
    const armour = tierReport(ladder, { hash: 3484657501, value: 45 }, 82)!;
    const evasion = tierReport(ladder, { hash: 53045048, value: 45 }, 82)!;
    expect(armour.current?.level).toBe(16);
    expect(evasion.current?.level).toBe(33);
  });

  it("não tem tier acima do melhor", () => {
    const report = tierReport(body, { value: 240, min: 225, max: 250 }, 84)!;
    expect(report.rank).toBe(1);
    expect(report.nextLevel).toBeUndefined();
    expect(report.bestRankAtLevel).toBe(1);
  });
});

describe("spawnWeight", () => {
  const mod: TierMod = {
    id: "x",
    gen: "prefix",
    group: "g",
    level: 1,
    stats: [],
    text: "",
    weightKey: ["ring", "amulet", "default"],
    weightVal: [0, 5, 1],
  };

  it("vale o primeiro peso cuja tag a peça tem", () => {
    expect(spawnWeight(mod, new Set(["ring", "default"]))).toBe(0);
    expect(spawnWeight(mod, new Set(["amulet", "default"]))).toBe(5);
    expect(spawnWeight(mod, new Set(["default"]))).toBe(1);
    expect(spawnWeight(mod, new Set([]))).toBe(0);
  });
});
