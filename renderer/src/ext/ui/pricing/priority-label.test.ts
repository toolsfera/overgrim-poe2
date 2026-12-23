import { describe, expect, it } from "vitest";
import { plainPriority } from "./priority-label";

describe("plainPriority", () => {
  it.each([
    ["# de vida máxima", "Vida máxima"],
    ["+#% à resistência a dano de fogo", "Resistência a dano de fogo"],
    ["# à Inteligência", "Inteligência"],
    ["Escudo de energia aumentado em #%", "Escudo de energia aumentado"],
    [
      "+(5-15)% a todas as resistências elementais",
      "Todas as resistências elementais",
    ],
    ["# to maximum Life", "Maximum Life"],
  ])("%s → %s", (label, plain) => {
    expect(plainPriority(label)).toBe(plain);
  });
});
