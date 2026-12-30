import { describe, expect, it } from "vitest";
import { relevantMods, type ModGroup } from "./relevant-mods";
import type { TierGrade } from "./tier-grade";

interface Row {
  mod: string;
  grade?: TierGrade;
}
const group = (id: string, ...rows: Row[]): ModGroup<Row> => ({
  id,
  title: id,
  rows,
});
const run = (...groups: ModGroup<Row>[]) => {
  const { groups: shown, hidden } = relevantMods(groups, (row) => row.grade);
  return {
    mods: shown.flatMap((group) => group.rows.map((row) => row.mod)),
    hidden,
  };
};

describe("relevantMods", () => {
  it("com build, some o que não ajuda e o talvez de tier fraco", () => {
    expect(
      run(
        group("useful", { mod: "vida", grade: "weak" }),
        group(
          "maybe",
          { mod: "vende", grade: "good" },
          { mod: "implícito" },
          { mod: "mana", grade: "weak" },
        ),
        group("useless", { mod: "luz", grade: "top" }, { mod: "espinhos" }),
      ),
    ).toEqual({ mods: ["vida", "vende", "implícito"], hidden: 3 });
  });

  it("sem build, ficam os tiers bons e ótimos", () => {
    expect(
      run(
        group(
          "all",
          { mod: "t1", grade: "top" },
          { mod: "t2", grade: "good" },
          { mod: "t6", grade: "fair" },
          { mod: "t9", grade: "weak" },
          { mod: "runa" },
        ),
      ),
    ).toEqual({ mods: ["t1", "t2"], hidden: 3 });
  });

  it("peça sem tier conhecido mostra todos", () => {
    expect(run(group("all", { mod: "a" }, { mod: "b" }))).toEqual({
      mods: ["a", "b"],
      hidden: 0,
    });
  });

  it("nada que preste: a lista fica vazia e a conta diz quantos são", () => {
    expect(run(group("all", { mod: "a", grade: "weak" }))).toEqual({
      mods: [],
      hidden: 1,
    });
  });
});
