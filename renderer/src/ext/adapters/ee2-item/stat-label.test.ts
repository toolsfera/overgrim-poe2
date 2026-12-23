import { describe, expect, it } from "vitest";
import { statLabel, statLabelFromLines } from "./stat-label";

describe("statLabel", () => {
  it("põe o sinal no padrão '# to' quando positivo", () => {
    expect(statLabel("# to maximum Life", 120)).toBe("+120 to maximum Life");
    expect(statLabel("#% to all Elemental Resistances", 35)).toBe(
      "+35% to all Elemental Resistances",
    );
    expect(statLabel("#% to Fire Resistance", -10)).toBe(
      "-10% to Fire Resistance",
    );
  });

  it("deixa os demais como estão", () => {
    expect(statLabel("#% increased Monster Damage", 30)).toBe(
      "30% increased Monster Damage",
    );
    expect(statLabel("Monsters are Armoured", undefined)).toBe(
      "Monsters are Armoured",
    );
  });
});

describe("statLabelFromLines", () => {
  const template =
    "Aliados em sua presença causam de # a # de dano de ataque elétrico adicionado";

  it("pega os dois números da linha do item, com ou sem a faixa da cópia avançada", () => {
    const want =
      "Aliados em sua presença causam de 2 a 5 de dano de ataque elétrico adicionado";
    expect(
      statLabelFromLines(template, [
        "Raridade: Raro",
        "Aliados em sua presença causam de 2 a 5 de dano de ataque elétrico adicionado",
      ]),
    ).toBe(want);
    expect(
      statLabelFromLines(template, [
        "Aliados em sua presença causam de 2(1-2) a 5(4-6) de dano de ataque elétrico adicionado",
      ]),
    ).toBe(want);
  });

  it("não se mete em mods de um número só nem inventa sem a linha", () => {
    expect(statLabelFromLines("# de mana máximo", ["20 de mana máximo"])).toBe(
      undefined,
    );
    expect(statLabelFromLines(template, ["20 de mana máximo"])).toBe(undefined);
  });
});
