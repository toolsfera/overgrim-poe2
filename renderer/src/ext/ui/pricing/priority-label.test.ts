import { describe, expect, it } from "vitest";
import { parseStatPriority } from "../../core/build-plan/stat-priority";
import {
  formatCompareDelta,
  formatCompareValue,
  plainPriority,
  priorityUnit,
} from "./priority-label";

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
    [
      "# ao nível de todas as habilidades de lacaio",
      "Nível de todas as habilidades de lacaio",
    ],
    ["Adiciona # a # de dano físico", "Dano físico (fixo)"],
    [
      "Adiciona # a # de dano de fogo a ataques",
      "Dano de fogo a ataques (fixo)",
    ],
    ["Adds # to # Physical Damage", "Flat Physical Damage"],
    [
      "Aliados em sua presença causam de # a # de dano de ataque elétrico adicionado",
      "Aliados em sua presença causam dano de ataque elétrico adicionado",
    ],
    ["Recupera # de vida por segundo", "Recupera vida por segundo"],
    ["Regenerate # Life per second", "Regenerate Life per second"],
    ["Resistências (soma)", "Resistências (soma)"],
  ])("%s → %s", (label, plain) => {
    const out = plainPriority(label);
    expect(out).toBe(plain);
    expect(out).not.toContain("#");
    expect(out).not.toContain("X");
  });
});

describe("priorityUnit", () => {
  it.each([
    ["Pseudo +#% total Resistance", "%"],
    ["#% increased Energy Shield", "%"],
    ["#% of Life Regenerated per second", "%/s"],
    ["Regenerate # Life per second", "/s"],
    ["+# to Level of all Minion Skills", "level"],
    ["# to maximum Life", ""],
    ["Adds # to # Physical Damage", ""],
  ])("%s → %s", (text, unit) => {
    expect(priorityUnit(parseStatPriority(1, text))).toBe(unit);
  });
});

describe("formatCompareValue and formatCompareDelta", () => {
  const num = (value: number) => String(value);

  it("formata valores com unidade, presente e vazio", () => {
    expect(formatCompareValue(15, true, "%", num, "Presente")).toBe("15%");
    expect(formatCompareValue(2.5, true, "%/s", num, "Presente")).toBe(
      "2.5%/s",
    );
    expect(formatCompareValue(40, true, "/s", num, "Presente")).toBe("40/s");
    expect(formatCompareValue(2, true, "level", num, "Presente")).toBe("+2");
    expect(formatCompareValue(66, true, "", num, "Presente")).toBe("66");
    expect(formatCompareValue(0, true, "%", num, "Presente")).toBe("Presente");
    expect(formatCompareValue(0, false, "%", num, "Presente")).toBe("—");
  });

  it("formata deltas com sinal e unidade", () => {
    expect(formatCompareDelta(15, "%", num)).toBe("+15%");
    expect(formatCompareDelta(-10, "%", num)).toBe("-10%");
    expect(formatCompareDelta(1.5, "%/s", num)).toBe("+1.5%/s");
    expect(formatCompareDelta(20, "/s", num)).toBe("+20/s");
    expect(formatCompareDelta(1, "level", num)).toBe("+1");
    expect(formatCompareDelta(-1, "level", num)).toBe("-1");
    expect(formatCompareDelta(35, "", num)).toBe("+35");
    expect(formatCompareDelta(0, "%", num)).toBe("");
  });
});
