import { describe, expect, it } from "vitest";
import {
  baseValue,
  defencesFor,
  valueTrend,
  type BaseValueInput,
} from "./base-value";

const base: BaseValueInput = {
  rarity: "normal",
  itemLevel: 60,
  canCraft: true,
  guideBase: false,
  grantsSkill: false,
  openPrefixes: 3,
  openSuffixes: 3,
  usefulMods: 0,
  topItemLevel: 75,
};

describe("baseValue", () => {
  it("base do guia vale guardar para a build", () => {
    const value = baseValue({ ...base, guideBase: true, grantsSkill: true });
    expect(value.build).toBe("keep");
    expect(value.keep).toBe(true);
    expect(value.reasons.map((reason) => reason.key)).toContain("grants_skill");
  });
  it("base branca de nível alto vale conferir; com qualidade, guardar", () => {
    expect(baseValue({ ...base, itemLevel: 82 }).market).toBe("maybe");
    expect(baseValue({ ...base, itemLevel: 82, quality: 25 }).market).toBe(
      "keep",
    );
  });
  it("mod fraturado fraco não faz um raro fraco parecer promissor", () => {
    const rare = { ...base, rarity: "rare", rareVerdict: "vendor" } as const;
    const weak = baseValue({ ...rare, fractured: "weak" });
    expect(weak.market).toBe("low");
    expect(weak.reasons.map((reason) => reason.key)).toContain(
      "fractured_weak",
    );
    expect(baseValue({ ...rare, fractured: "sought" }).market).toBe("maybe");
    expect(
      baseValue({ ...rare, rareVerdict: "check", fractured: "sought" }).market,
    ).toBe("keep");
  });
  it("o preço visto no trade manda na estimativa", () => {
    const value = baseValue({
      ...base,
      rarity: "rare",
      rareVerdict: "promising",
      seenPrice: "low",
    });
    expect(value.market).toBe("low");
    expect(
      value.reasons
        .filter((reason) => reason.side === "market")
        .map((reason) => reason.key),
    ).toEqual(["seen_price"]);
  });
  it("base comum sem nada pode descartar", () => {
    const value = baseValue({ ...base, openPrefixes: 0, openSuffixes: 0 });
    expect(value.keep).toBe(false);
  });
  it("raro promissor vale no mercado mesmo sem servir na build", () => {
    const value = baseValue({
      ...base,
      rarity: "rare",
      openPrefixes: 0,
      openSuffixes: 0,
      rareVerdict: "promising",
    });
    expect(value.market).toBe("keep");
    expect(value.build).toBe("low");
  });
  it("corrompido perde no mercado", () => {
    const value = baseValue({ ...base, canCraft: false, itemLevel: 82 });
    expect(value.market).toBe("low");
  });
  it("defesa errada para o guia pesa contra", () => {
    const value = baseValue({ ...base, defenceFits: false });
    expect(
      value.reasons.find((reason) => reason.key === "defence_off")?.good,
    ).toBe(false);
  });
});

describe("valueTrend / defencesFor", () => {
  it("compara níveis", () => {
    expect(valueTrend("low", "keep")).toBe(1);
    expect(valueTrend("keep", "maybe")).toBe(-1);
    expect(valueTrend("maybe", "maybe")).toBe(0);
  });
  it("lê a dica de atributo", () => {
    expect([...(defencesFor("Str/Int") ?? [])]).toEqual(["ar", "es"]);
    expect(defencesFor(undefined)).toBeUndefined();
  });
});
