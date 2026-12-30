import { describe, expect, it } from "vitest";
import {
  buildSearch,
  distinctiveChunk,
  escapeRegex,
  numberAtLeast,
  numberInRange,
  propertyFragment,
  statFragment,
  tierFragment,
} from "./game-search";

/** A busca do jogo não liga para caixa; aqui o regex do JS faz o papel dela. */
const matches = (fragment: string, text: string) =>
  new RegExp(fragment, "i").test(text);

describe("números na busca", () => {
  it("mínimo casa com todo número maior ou igual, seguido de %", () => {
    for (const min of [2, 5, 9, 10, 45, 70, 75, 99, 100, 150]) {
      // Na busca o trecho vem depois de ".*", que casa com o fim do número.
      const exp = new RegExp(`.*${numberAtLeast(min)}%`);

      for (let value = 0; value <= 400; value++) {
        expect(exp.test(`+${value}%`), `${min} vs ${value}`).toBe(value >= min);
      }
    }
  });

  it("sem mínimo útil, qualquer número", () => {
    expect(numberAtLeast(0)).toBe("\\d+");
    expect(numberAtLeast(1)).toBe("\\d+");
  });

  it("faixa de níveis exata", () => {
    const exp = new RegExp(`^${numberInRange(7, 16)}$`);

    for (let value = 1; value <= 20; value++) {
      expect(exp.test(String(value)), String(value)).toBe(
        value >= 7 && value <= 16,
      );
    }

    expect(numberInRange(7, 16)).toBe("([7-9]|1[0-6])");
  });
});

describe("trechos de mods", () => {
  const speed = "Velocidade de movimento aumentada em #%";
  const slow = "Velocidade de movimento reduzida em #%";
  const attack = "Velocidade de ataque aumentada em #%";

  it("pega o trecho mais curto que só este texto tem", () => {
    expect(distinctiveChunk(speed, [slow, attack])).toBe("movimento aumentada");
    expect(
      distinctiveChunk("#% à resistência a dano de fogo", [
        "#% à resistência a dano de frio",
      ]),
    ).toBe("de fogo");
  });

  it("não atravessa a quebra de linha de mods com duas linhas", () => {
    const chunk = distinctiveChunk(
      "Jogadores ficam marcados para morrer por # segundos\napós matar um monstro raro",
      ["Jogadores ficam amaldiçoados"],
    );
    expect(chunk.includes("\n")).toBe(false);
    expect(chunk).toBe("matar");
  });

  it("valor mínimo depois do texto, com o % colado", () => {
    const text = statFragment(speed, [slow, attack], 25);
    expect(text).toBe("movimento aumentada.*([3-9]\\d|2[5-9]|\\d\\d\\d)%");
    expect(matches(text, "Velocidade de movimento aumentada em 30%")).toBe(
      true,
    );
    expect(matches(text, "Velocidade de movimento aumentada em 20%")).toBe(
      false,
    );
    expect(matches(text, "Velocidade de movimento reduzida em 30%")).toBe(
      false,
    );
  });

  it("sem mínimo, o trecho é um pedaço do mod como o jogo escreve", () => {
    const text = statFragment("Escudo de energia aumentado em #%", [
      "Escudo de energia máximo aumentado em #%",
      "Dano aumentado em #%",
    ]);
    expect(text).toBe("energia aumentado");
    expect(matches(text, "Escudo de energia aumentado em 40%")).toBe(true);
  });

  it("valor antes do texto (resistências, vida)", () => {
    const fire = statFragment(
      "#% à resistência a dano de fogo",
      ["#% à resistência a dano de frio", "#% à resistência a dano elétrico"],
      30,
    );
    expect(matches(fire, "+35% à resistência a dano de fogo")).toBe(true);
    expect(matches(fire, "+35% à resistência a dano de frio")).toBe(false);
    expect(matches(fire, "+25% à resistência a dano de fogo")).toBe(false);
    const life = statFragment("# de vida máxima", ["# de mana máximo"], 70);
    expect(matches(life, "+80 de vida máxima")).toBe(true);
    expect(matches(life, "+60 de vida máxima")).toBe(false);
  });

  it("sem valor: só o trecho, com caracteres de regex escapados", () => {
    expect(
      statFragment("Monstros causam #% do dano como dano extra de fogo", [
        "Monstros causam #% do dano como dano extra de frio",
      ]),
    ).toBe("de fogo");
    expect(escapeRegex("a+b (c)")).toBe("a\\+b \\(c\\)");
  });

  it("propriedade e nível da pedra-guia", () => {
    const labels = [
      "Raridade de Itens: ",
      "Raridade de Monstros: ",
      "Tamanho de Grupos de Monstros: ",
    ];
    const rarity = propertyFragment(labels[0], labels.slice(1), 50);
    expect(matches(rarity, "Raridade de Itens: +55%")).toBe(true);
    expect(matches(rarity, "Raridade de Itens: +45%")).toBe(false);
    expect(matches(rarity, "Raridade de Monstros: +55%")).toBe(false);
    const tier = tierFragment("Pedra-guia (Nível #)", 13, 16);
    expect(tier).toBe("nível 1[3-6]\\)");
    expect(matches(tier, "Pedra-guia (Nível 15)")).toBe(true);
    expect(matches(tier, "Pedra-guia (Nível 12)")).toBe(false);
  });
});

describe("montagem", () => {
  it("todos, qualquer e exclusões", () => {
    expect(buildSearch({ include: ["a", "b"], mode: "all" })).toBe('"a" "b"');
    expect(buildSearch({ include: ["a", "b"], mode: "any" })).toBe('"a|b"');
    expect(
      buildSearch({
        include: ["a"],
        mode: "all",
        exclude: ["x", "y"],
        extra: ['"!corrompido"'],
      }),
    ).toBe('"a" "!corrompido" "!x|y"');
    expect(buildSearch({ include: [], mode: "any" })).toBe("");
  });
});
