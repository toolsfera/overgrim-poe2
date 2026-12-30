import { describe, expect, it } from "vitest";
import { parseStatPriority } from "../build-plan/stat-priority";
import {
  bestReplacement,
  chooseReplacement,
  compareItems,
  lineValue,
  statTotal,
} from "./item-compare";

const part = (rank: number, text: string) => parseStatPriority(rank, text);
const guide = [
  part(1, "Pseudo +#% total Resistance"),
  part(2, "# to maximum Life"),
  part(3, "#% to Chaos Resistance"),
];

describe("lineValue", () => {
  it("lê faixas, dano e número simples", () => {
    expect(lineValue("+(10-20)% to Fire Resistance")).toBe(15);
    expect(lineValue("Adds 2 to 5 Lightning Damage")).toBe(3.5);
    expect(lineValue("+45 to maximum Life")).toBe(45);
  });
});

describe("statTotal", () => {
  it("soma resistências no pseudo, contando 'all' três vezes", () => {
    const mods = [
      { text: "+10% to all Elemental Resistances" },
      { text: "+20% to Fire Resistance" },
      { text: "+40 to maximum Life" },
    ];
    expect(statTotal(mods, guide[0])).toBe(50);
    expect(statTotal(mods, guide[1])).toBe(40);
  });
  it("mod de dois atributos ou duas resistências conta duas vezes", () => {
    const attributes = part(1, "Pseudo +# total Attributes");
    expect(
      statTotal([{ text: "+20 to Strength and Dexterity" }], attributes),
    ).toBe(40);
    expect(statTotal([{ text: "+20 to Strength" }], attributes)).toBe(20);
    expect(
      statTotal([{ text: "+20% to Fire and Cold Resistances" }], guide[0]),
    ).toBe(40);
  });
  it("usa o valor do EE2 com a ref", () => {
    expect(
      statTotal([{ text: "+#% to Cold Resistance", value: 30 }], guide[0]),
    ).toBe(30);
  });
});

describe("compareItems", () => {
  it("mais resistência e vida vale trocar", () => {
    const comparison = compareItems(
      [
        { text: "+#% to Fire Resistance", value: 35 },
        { text: "+# to maximum Life", value: 60 },
      ],
      [{ text: "+20% to Fire Resistance" }, { text: "+30 to maximum Life" }],
      guide,
    );
    expect(comparison.verdict).toBe("better");
    expect(comparison.gains).toBe(2);
  });
  it("perder o nº 1 do guia é pior", () => {
    const comparison = compareItems(
      [{ text: "+# to maximum Life", value: 50 }],
      [{ text: "+40% to Fire Resistance" }, { text: "+45 to maximum Life" }],
      guide,
    );
    expect(comparison.verdict).toBe("worse");
  });
  it("sem guia, compara o básico", () => {
    const comparison = compareItems(
      [{ text: "+# to maximum Life", value: 80 }],
      [{ text: "+20 to maximum Life" }],
      [],
    );
    expect(comparison.verdict).toBe("better");
  });
});

describe("bestReplacement", () => {
  it("escolhe o anel mais fraco para trocar", () => {
    const best = bestReplacement(
      [{ text: "+# to maximum Life", value: 50 }],
      [
        { item: "forte", mods: [{ text: "+70 to maximum Life" }] },
        { item: "fraco", mods: [{ text: "+10 to maximum Life" }] },
      ],
      guide,
    );
    expect(best?.item).toBe("fraco");
    expect(best?.comparison.verdict).toBe("better");
  });
});

describe("chooseReplacement", () => {
  const life = (value: number) => ({ text: `+${value} to maximum Life` });
  const fire = (value: number) => ({ text: `+${value}% to Fire Resistance` });
  const ring = [
    { text: "+# to maximum Life", value: 50 },
    { text: "+#% to Fire Resistance", value: 20 },
  ];
  const strong = { item: "forte", mods: [life(70), fire(30)] };
  const weak = { item: "fraco", mods: [life(10), fire(5)] };

  it("tira o mais fraco dos dois anéis", () => {
    const choice = chooseReplacement(ring, [strong, weak], guide);
    expect(choice).toMatchObject({ index: 1, worn: false });
    expect(choice?.comparison?.verdict).toBe("better");
  });

  it("com um lugar vazio, ninguém sai", () => {
    expect(chooseReplacement(ring, [strong, { mods: [] }], guide)?.index).toBe(
      1,
    );
  });

  it("reconhece um anel que já está no personagem", () => {
    const worn = { item: "este", mods: [life(50), fire(20)] };
    expect(chooseReplacement(ring, [worn, weak], guide)).toMatchObject({
      index: 0,
      worn: true,
    });
  });

  it("vale a escolha do jogador", () => {
    expect(chooseReplacement(ring, [strong, weak], guide, 0)).toMatchObject({
      index: 0,
      worn: false,
    });
  });

  it("o que está na mochila não está em uso, mesmo que a build diga", () => {
    const sold = { item: "este", mods: [life(50), fire(20)] };
    const loose = { worn: false } as const;
    expect(
      chooseReplacement(ring, [weak, sold], guide, -1, loose),
    ).toMatchObject({ index: 0, worn: false, outdated: 1 });
    // Só há um lugar, e o que está nele já saiu: não há com o que comparar.
    const only = chooseReplacement(ring, [sold], guide, -1, loose);
    expect(only).toMatchObject({ index: 0, worn: false, outdated: 0 });
    expect(only?.comparison).toBeUndefined();
  });

  it("o que está no corpo está em uso, mesmo que a build não saiba", () => {
    expect(
      chooseReplacement(ring, [strong, weak], guide, -1, {
        worn: true,
        index: 0,
      }),
    ).toMatchObject({ index: 0, worn: true, outdated: -1 });
  });
});
