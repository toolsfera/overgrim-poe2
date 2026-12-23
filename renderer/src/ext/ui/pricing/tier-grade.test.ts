import { describe, expect, it } from "vitest";
import { showsRoll, tierGrade } from "./mod-tier-rows";

describe("tierGrade", () => {
  it("só o T1 é o melhor, e o último tier é fraco", () => {
    expect(tierGrade(1, 10)).toBe("top");
    expect(tierGrade(1, 1)).toBe("top");
    expect(tierGrade(2, 2)).toBe("weak");
    expect(tierGrade(10, 10)).toBe("weak");
  });

  it("divide a escada entre fraco, médio e bom", () => {
    expect(tierGrade(8, 10)).toBe("weak");
    expect(tierGrade(6, 10)).toBe("fair");
    expect(tierGrade(3, 10)).toBe("good");
    expect(tierGrade(2, 4)).toBe("good");
    expect(tierGrade(3, 4)).toBe("fair");
  });
});

it("mostra o roll só nos tiers bons", () => {
  expect(showsRoll({ grade: "top", rollPct: 96 })).toBe(true);
  expect(showsRoll({ grade: "good", rollPct: 0 })).toBe(true);
  expect(showsRoll({ grade: "fair", rollPct: 100 })).toBe(false);
  // Valor fixo (ex.: +1 ao nível): não há roll.
  expect(showsRoll({ grade: "top" })).toBe(false);
});
