import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ESSENCE_GUIDE_GROUPS,
  essenceFamilies,
  essenceGuide,
  fillStatTemplate,
  guideCellForSlot,
  parseEssences,
} from "./essences";

const essences = parseEssences(
  readFileSync(
    new URL(
      "../../../../public/ext-data/crafting/essences.json",
      import.meta.url,
    ),
    "utf8",
  ),
)._unsafeUnwrap();
const families = essenceFamilies(essences);
const family = (type: string) =>
  families.find((family) => family.type === type)!;

describe("essências com os dados do PoB", () => {
  it("junta os quatro graus por família, com as especiais no fim", () => {
    const life = family("Life");
    expect(Object.keys(life.byGrade).sort()).toEqual(
      ["greater", "lesser", "normal", "perfect"].sort(),
    );
    expect(life.main.name).toBe("Essence of the Body");
    expect(families[0].type).toBe("Life");
    const firstSpecial = families.findIndex((family) => family.special);
    expect(families.slice(firstSpecial).every((family) => family.special)).toBe(
      true,
    );
    expect(family("Hysteria").special).toBe(true);
  });
});

describe("essenceGuide", () => {
  const guide = essenceGuide(families);
  const row = (type: string, grade: string) =>
    guide.find((row) => row.family.type === type && row.grade === grade)!;

  it("uma linha por versão, com o nome só na primeira", () => {
    const life = guide.filter((row) => row.family.type === "Life");
    expect(life.map((row) => row.grade)).toEqual([
      "lesser",
      "normal",
      "greater",
      "perfect",
    ]);
    expect(life.map((row) => row.first)).toEqual([true, false, false, false]);
    expect(life[0].span).toBe(4);
  });

  it("uma peça só vê o efeito dela", () => {
    const { cells } = row("Life", "greater");
    const helmet = guideCellForSlot(cells.armour, "helmet");
    expect(helmet.lines).toHaveLength(1);
    expect(helmet.lines[0].slots).toEqual(["helmet"]);
    expect(helmet.missing).toEqual([]);
    expect(guideCellForSlot(cells.attack, "bow").lines).toEqual([]);
  });

  it("vida: efeitos diferentes por peça nas armaduras e nada em armas", () => {
    const greater = row("Life", "greater");
    const armour = greater.cells.armour;
    expect(armour.wholeGroup).toBe(false);
    expect(armour.lines.length).toBe(2);
    expect(armour.lines.flatMap((line) => line.slots).sort()).toEqual(
      [...ESSENCE_GUIDE_GROUPS.armour].sort(),
    );
    expect(greater.cells.attack.lines).toEqual([]);
    expect(greater.cells.attack.missing).toEqual([]);
  });

  it("dano físico: só em armas de ataque, uma e duas mãos separadas", () => {
    const normal = row("Physical", "normal");
    expect(normal.cells.armour.lines).toEqual([]);
    const attack = normal.cells.attack;
    expect(attack.lines.length).toBe(2);
    const oneHand = attack.lines.find((line) =>
      line.slots.includes("oneHand"),
    )!;
    expect(oneHand.slots).toContain("bow");
    expect(oneHand.slots).not.toContain("twoHand");
  });

  it("anota as peças do grupo onde não funciona", () => {
    // Essência da Mente: luvas, botas e capacete, mas não torso.
    const mind = row("Mana", "normal").cells.armour;
    expect(mind.lines.length).toBeGreaterThan(0);
    expect(mind.missing).toContain("body");
  });

  it("a do Abismo vale para qualquer peça", () => {
    const abyss = row("Abyss", "normal");

    for (const cell of Object.values(abyss.cells)) {
      expect(cell.wholeGroup).toBe(true);
    }
  });
});

describe("fillStatTemplate", () => {
  it("põe as faixas no lugar de cada # e o + quando o jogo usa", () => {
    expect(
      fillStatTemplate("Adiciona # a # de dano físico", {
        hash: 1,
        values: [
          [4, 6],
          [7, 11],
        ],
        plus: false,
      }),
    ).toBe("Adiciona (4-6) a (7-11) de dano físico");
    expect(
      fillStatTemplate("# de vida máxima", {
        hash: 1,
        values: [[30, 39]],
        plus: true,
      }),
    ).toBe("+(30-39) de vida máxima");
    expect(
      fillStatTemplate("#% de velocidade", {
        hash: 1,
        values: [[30, 30]],
        plus: false,
      }),
    ).toBe("30% de velocidade");
  });

  it("desiste quando a quantidade de # não bate", () => {
    expect(
      fillStatTemplate("# a #", { hash: 1, values: [[1, 2]], plus: false }),
    ).toBeUndefined();
  });
});
