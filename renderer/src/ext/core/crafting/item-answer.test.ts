import { describe, expect, it } from "vitest";
import { compareItems } from "../build-checker/item-compare";
import { parseStatPriority } from "../build-plan/stat-priority";
import { itemAnswer, worthCrafting } from "./item-answer";

describe("itemAnswer", () => {
  it("pior que a atual nunca é boa, mesmo com mods úteis", () => {
    expect(
      itemAnswer({ fit: "good", swap: "worse", build: "keep", market: "low" }),
    ).toEqual({ key: "discard", tone: "no" });
  });
  it("mantém a Blackbraid quando o raro não cobre as prioridades do guia", () => {
    const priorities = [
      "Pseudo +#% total Resistance",
      "# to Strength",
      "# to Spirit",
    ].map((text, index) => parseStatPriority(index + 1, text));
    const comparison = compareItems(
      [
        { text: "+39 to maximum Life" },
        { text: "+15 to maximum Energy Shield" },
      ],
      [{ text: "+40% to Fire Resistance" }],
      priorities,
    );
    const input = {
      fit: "good",
      swap: comparison.verdict,
      build: "keep",
      market: "low",
    } as const;

    expect(
      comparison.rows.map(({ current, candidate }) => [current, candidate]),
    ).toEqual([
      [40, 0],
      [0, 0],
      [0, 0],
    ]);
    expect(itemAnswer(input).key).toBe("discard");
    expect(worthCrafting(input)).toBe(false);
  });
  it("pior que a atual mas vende: vender", () => {
    expect(itemAnswer({ swap: "worse", market: "keep" }).key).toBe("sell");
  });
  it("sem estimativa de mercado, desaconselha a troca sem mandar descartar", () => {
    expect(itemAnswer({ swap: "worse", fit: "good" }).key).toBe("no_swap");
  });
  it("melhor que a atual: trocar", () => {
    expect(itemAnswer({ swap: "better", market: "low" })).toEqual({
      key: "swap",
      tone: "go",
    });
  });
  it("lugar vazio: equipar", () => {
    expect(itemAnswer({ swap: "empty" }).key).toBe("equip");
  });
  it("sem personagem: pelo encaixe e valor", () => {
    expect(itemAnswer({ fit: "good" }).key).toBe("good_fit");
    expect(itemAnswer({ build: "keep", market: "low" }).key).toBe("craft");
    expect(itemAnswer({ build: "low", market: "low" }).key).toBe("discard");
  });
});

describe("worthCrafting", () => {
  it("não vale craftar o que é pior que a atual", () => {
    expect(worthCrafting({ swap: "worse", build: "keep" })).toBe(false);
    expect(worthCrafting({ swap: "even", build: "keep" })).toBe(true);
    expect(worthCrafting({ build: "low", market: "low" })).toBe(false);
  });
  it("só sugere orbs quando algum lado justifica guardar", () => {
    expect(worthCrafting({ swap: "even" })).toBe(false);
    expect(worthCrafting({ build: "low" })).toBe(false);
    expect(worthCrafting({ swap: "even", market: "maybe" })).toBe(true);
  });
});

it("peça inacabada que pode passar a atual não é para descartar", () => {
  const input = { swap: "worse", market: "low", potential: true } as const;
  expect(itemAnswer(input)).toEqual({ key: "work", tone: "maybe" });
  expect(worthCrafting(input)).toBe(true);
  expect(itemAnswer({ ...input, swap: "better" }).key).toBe("swap");
});
