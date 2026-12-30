import { describe, expect, it } from "vitest";
import {
  DEFAULT_RANKING_RULES,
  displayPrice,
  findInRanking,
  uniqueValue,
  liquidityFactor,
  parseMarketSnapshot,
  rankUniques,
  referenceLine,
  tierFor,
  type MarketLine,
} from "./ranking";

function line(over: Partial<MarketLine> & { name: string }): MarketLine {
  return {
    base: "Base",
    type: "UniqueArmours",
    divine: 1,
    listings: 50,
    ...over,
  };
}

describe("referenceLine", () => {
  it("usa a linha não corrompida com mais anúncios", () => {
    const lines = [
      line({ name: "X", base: "Runemastered Robe", divine: 900, listings: 1 }),
      line({ name: "X", base: "Robe", divine: 300, listings: 40 }),
      line({
        name: "X",
        base: "Robe",
        divine: 500,
        listings: 90,
        corrupted: true,
      }),
    ];
    expect(referenceLine(lines).base).toBe("Robe");
    expect(referenceLine(lines).divine).toBe(300);
  });

  it("aceita corrompido quando é a única linha", () => {
    const only = line({ name: "Voices", corrupted: true, listings: 3 });
    expect(referenceLine([only])).toBe(only);
  });
});

describe("liquidez e tiers", () => {
  it("dá desconto a preços com poucos anúncios", () => {
    expect(liquidityFactor(0, DEFAULT_RANKING_RULES)).toBeCloseTo(0.4);
    expect(liquidityFactor(5, DEFAULT_RANKING_RULES)).toBeCloseTo(0.7);
    expect(liquidityFactor(10, DEFAULT_RANKING_RULES)).toBe(1);
    expect(liquidityFactor(500, DEFAULT_RANKING_RULES)).toBe(1);
  });

  it("separa os tiers pelo preço ajustado", () => {
    expect(tierFor(120, DEFAULT_RANKING_RULES)).toBe("S");
    expect(tierFor(5, DEFAULT_RANKING_RULES)).toBe("A");
    expect(tierFor(1.2, DEFAULT_RANKING_RULES)).toBe("B");
    expect(tierFor(0.1, DEFAULT_RANKING_RULES)).toBe("C");
    expect(tierFor(0.02, DEFAULT_RANKING_RULES)).toBe("D");
  });
});

describe("rankUniques", () => {
  const lines = [
    line({ name: "Liquid", divine: 100, listings: 800 }),
    line({ name: "Rare listing", divine: 200, listings: 2 }),
    line({ name: "Cheap", divine: 0.05, listings: 300, type: "UniqueJewels" }),
  ];

  it("ordena pelo preço ajustado, não pelo preço bruto", () => {
    const { ranked } = rankUniques({ lines }, []);
    // 200 com 2 anúncios vale 200 × 0,52 = 104, pouco acima de 100 com 800.
    expect(ranked.map((unique) => unique.name)).toEqual([
      "Rare listing",
      "Liquid",
      "Cheap",
    ]);
    expect(ranked[0]).toMatchObject({ rank: 1, thin: true, tier: "S" });
    expect(ranked[0].adjusted).toBeCloseTo(104);
    expect(ranked[1]).toMatchObject({ rank: 2, thin: false, tier: "S" });
    expect(ranked[2]).toMatchObject({ category: "jewel", tier: "D" });
  });

  it("soma os anúncios de todas as linhas e guarda as outras bases", () => {
    const { ranked } = rankUniques(
      {
        lines: [
          line({ name: "X", base: "Robe", divine: 10, listings: 6 }),
          line({
            name: "X",
            base: "Runemastered Robe",
            divine: 40,
            listings: 4,
          }),
        ],
      },
      [],
    );
    expect(ranked[0].listings).toBe(10);
    expect(ranked[0].thin).toBe(false);
    expect(ranked[0].reference.base).toBe("Robe");
    expect(ranked[0].others.map((other) => other.base)).toEqual([
      "Runemastered Robe",
    ]);
  });

  it("usa o preço ao vivo quando existe", () => {
    const { ranked } = rankUniques(
      { lines },
      [],
      DEFAULT_RANKING_RULES,
      (name) => (name === "Cheap" ? 500 : undefined),
    );
    expect(ranked[0].name).toBe("Cheap");
    expect(ranked[0]).toMatchObject({ divine: 500, live: true });
    expect(ranked[1].live).toBe(false);
  });

  it("lista os únicos do jogo sem anúncio", () => {
    const { unpriced } = rankUniques({ lines }, [
      { name: "Liquid", bases: ["Base"] },
      { name: "Zeta", bases: ["Ring"] },
      { name: "Alpha", bases: ["Amulet"] },
    ]);
    expect(unpriced.map((unique) => unique.name)).toEqual(["Alpha", "Zeta"]);
  });
});

describe("findInRanking", () => {
  const ranking = rankUniques(
    {
      lines: [
        line({ name: "X", base: "Robe", divine: 10, listings: 60 }),
        line({ name: "X", base: "Runemastered Robe", divine: 40, listings: 5 }),
        line({
          name: "X",
          base: "Robe",
          divine: 2,
          listings: 3,
          corrupted: true,
        }),
      ],
    },
    [],
  );

  it("usa a linha da base do item, com o desconto dela", () => {
    const match = findInRanking(ranking, {
      name: "X",
      base: "Runemastered Robe",
      corrupted: false,
    })!;
    expect(match.line?.divine).toBe(40);
    expect(match.adjusted).toBeCloseTo(28); // 40 × 0,7
  });

  it("separa o corrompido do normal", () => {
    const match = findInRanking(ranking, {
      name: "X",
      base: "Robe",
      corrupted: true,
    })!;
    expect(match.line?.corrupted).toBe(true);
    expect(match.adjusted).toBeCloseTo(2 * 0.58);
  });

  it("cai no preço de referência quando a base não tem linha", () => {
    const match = findInRanking(ranking, {
      name: "X",
      base: "Outra",
      corrupted: false,
    })!;
    expect(match.line).toBeUndefined();
    expect(match.adjusted).toBe(10);
    expect(
      findInRanking(ranking, { name: "Y", base: "Robe", corrupted: false }),
    ).toBeUndefined();
  });
});

describe("valor e preço para mostrar", () => {
  it("decide a faixa de valor do único", () => {
    expect(uniqueValue(0.5)).toBe("high");
    expect(uniqueValue(0.05)).toBe("medium");
    expect(uniqueValue(0.005)).toBe("low");
  });

  it("mostra em exalted abaixo de 1 divine", () => {
    expect(displayPrice(12.5, { exalted: 248 })).toEqual({
      amount: 12.5,
      currency: "divine",
    });
    expect(displayPrice(0.25, { exalted: 248 })).toEqual({
      amount: 62,
      currency: "exalted",
    });
    expect(displayPrice(0.25, {})).toEqual({
      amount: 0.25,
      currency: "divine",
    });
  });
});

describe("parseMarketSnapshot", () => {
  it("lê o retrato gerado pelo script", () => {
    const parsed = parseMarketSnapshot(
      JSON.stringify({
        league: "Liga",
        fetchedAt: "2026-12-18T10:00:00Z",
        rates: { exalted: 248 },
        lines: [
          {
            name: "Mageblood",
            base: "Utility Belt",
            type: "UniqueAccessories",
            divine: 383.9,
            listings: 811,
            level: 55,
            change7d: 242.8,
          },
        ],
      }),
    );
    expect(parsed._unsafeUnwrap().lines[0]).toEqual({
      name: "Mageblood",
      base: "Utility Belt",
      type: "UniqueAccessories",
      divine: 383.9,
      listings: 811,
      level: 55,
      change7d: 242.8,
    });
  });

  it("recusa tipo desconhecido e aponta o campo", () => {
    const parsed = parseMarketSnapshot(
      JSON.stringify({
        league: "L",
        fetchedAt: "t",
        rates: {},
        lines: [
          { name: "X", base: "B", type: "Currency", divine: 1, listings: 1 },
        ],
      }),
    );
    expect(parsed._unsafeUnwrapErr()).toMatchObject({
      kind: "invalid-field",
      path: "$.lines[0].type",
    });
  });

  it("aceita o arquivo embutido no app", async () => {
    const { readFile } = await import("node:fs/promises");
    const json = await readFile(
      new URL(
        "../../../../public/ext-data/uniques/market-snapshot.json",
        import.meta.url,
      ),
      "utf8",
    );
    const snapshot = parseMarketSnapshot(json)._unsafeUnwrap();
    expect(snapshot.lines.length).toBeGreaterThan(100);
    expect(snapshot.rates.exalted).toBeGreaterThan(1);
  });
});
