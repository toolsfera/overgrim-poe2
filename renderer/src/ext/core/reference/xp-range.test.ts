import { describe, expect, it } from "vitest";
import { expMultiplier } from "./campaign-progress";
import { GOOD_XP, goodXpAreas, xpAdvice, xpRuler } from "./xp-range";

describe("goodXpAreas", () => {
  it("vai da área mais fraca que rende 90% até a mais forte sem penalidade", () => {
    for (const level of [1, 20, 40, 65, 95]) {
      const { low, high } = goodXpAreas(level);
      expect(low).toBeLessThanOrEqual(level);
      expect(expMultiplier(level, low)).toBeGreaterThanOrEqual(GOOD_XP);
      expect(expMultiplier(level, high)).toBe(100);

      if (low > 1) {
        expect(expMultiplier(level, low - 1)).toBeLessThan(GOOD_XP);
      }

      if (high < 90) {
        expect(expMultiplier(level, high + 1)).toBeLessThan(100);
      }
    }
  });

  it("a folga para cima é 3 mais um a cada 16 níveis", () => {
    expect(goodXpAreas(40).high).toBe(45);
    expect(goodXpAreas(15).high).toBe(18);
  });
});

describe("xpAdvice", () => {
  it("diz para que lado a área está errada", () => {
    expect(xpAdvice(40, 42)).toBe("good");
    expect(xpAdvice(40, 20)).toBe("too-low");
    expect(xpAdvice(1, 40)).toBe("too-high");
  });
});

describe("xpRuler", () => {
  it("marca a faixa boa e a área atual", () => {
    const { low, high } = goodXpAreas(42);
    const cells = xpRuler(42, 44);
    expect(cells.filter((cell) => cell.good).map((cell) => cell.level)).toEqual(
      Array.from({ length: high - low + 1 }, (_, i) => low + i),
    );
    expect(cells.find((cell) => cell.here)?.level).toBe(44);
  });

  it("área fora da régua fica na ponta", () => {
    expect(xpRuler(42, 1)[0].here).toBe(true);
    expect(xpRuler(42, 80).at(-1)?.here).toBe(true);
  });
});
