import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  filterGems,
  gemAttribute,
  gemToCut,
  parseGems,
  sortGems,
} from "./gems";

const JSON_DATA = JSON.stringify({
  gems: [
    {
      name: "Leap Slam",
      type: "Attack",
      tags: ["Melee", "Slam"],
      weapons: ["One Hand Mace", "Two Hand Mace"],
      str: 100,
      tier: 7,
      maxLevel: 20,
      description: "Jump into the air.",
    },
    {
      name: "Ice Nova",
      type: "Spell",
      tags: ["AoE", "Cold"],
      int: 100,
      tier: 1,
      maxLevel: 20,
    },
    {
      name: "Rapid Attacks I",
      type: "Support",
      support: true,
      tags: ["Attack"],
      dex: 100,
      tier: 1,
      family: "Rapid Attacks",
    },
    { name: "Molten Crash", type: "Attack", tags: ["Shapeshift"] },
  ],
});

function data() {
  const result = parseGems(JSON_DATA);

  if (result.isErr()) {
    throw new Error(JSON.stringify(result.error));
  }

  return result.value;
}

describe("gemas", () => {
  it("lê os campos e preenche o que falta", () => {
    const [leap, , rapid, molten] = data();
    expect(leap).toMatchObject({
      weapons: ["One Hand Mace", "Two Hand Mace"],
      str: 100,
      dex: 0,
      support: false,
      description: "Jump into the air.",
    });
    expect(rapid).toMatchObject({
      support: true,
      family: "Rapid Attacks",
      maxLevel: 1,
    });
    expect(molten).toMatchObject({ tier: 0, description: null, weapons: [] });
  });

  it("acha o atributo principal", () => {
    const [leap, ice, rapid, molten] = data();
    expect([leap, ice, rapid, molten].map(gemAttribute)).toEqual([
      "str",
      "int",
      "dex",
      null,
    ]);
  });

  it("filtra por tipo e atributo e ordena por tier", () => {
    const list = data();
    expect(
      filterGems(list, { kind: "support", attribute: null }).map(
        (gem) => gem.name,
      ),
    ).toEqual(["Rapid Attacks I"]);
    expect(
      filterGems(list, { kind: "skill", attribute: "int" }).map(
        (gem) => gem.name,
      ),
    ).toEqual(["Ice Nova"]);
    expect(sortGems(list, (gem) => gem.name).map((gem) => gem.name)).toEqual([
      "Ice Nova",
      "Rapid Attacks I",
      "Leap Slam",
      "Molten Crash",
    ]);
  });

  it("aponta o campo errado", () => {
    const result = parseGems(JSON.stringify({ gems: [{ name: "X" }] }));
    expect(result.isErr() && result.error).toMatchObject({
      path: "$.gems[0].type",
    });
  });
});

describe("gemas do jogo", () => {
  const read = (file: string) =>
    readFileSync(`public/ext-data/reference/${file}`, "utf8");
  const gems = parseGems(read("gems.json"))._unsafeUnwrap();
  const byName = new Map(gems.map((gem) => [gem.name, gem]));

  it("Espectro e Companheiro apontam para a gema que se corta", () => {
    expect(gemToCut("Spectre")).toBe("Bind Spectre");
    expect(gemToCut("Spectre: Vaal Guard")).toBe("Bind Spectre");
    expect(gemToCut("Companion")).toBe("Tame Beast");
    expect(gemToCut("Chaos Attunement")).toBe("Chaos Attunement");

    for (const name of ["Bind Spectre", "Tame Beast"]) {
      expect(byName.get(name)?.groups.length).toBeGreaterThan(0);
    }
  });

  it("as descrições em português não trazem marcação do jogo", () => {
    const texts = Object.entries(
      JSON.parse(read("gem-descriptions.pt.json")) as Record<string, string>,
    );
    expect(texts.length).toBeGreaterThan(1000);
    expect(texts.filter(([, text]) => /[[\]{}]/.test(text))).toEqual([]);
  });
});
