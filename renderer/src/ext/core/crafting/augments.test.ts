import { describe, expect, it } from "vitest";
import {
  augmentCellForSlot,
  augmentCells,
  augmentSection,
  augmentSections,
  englishStatRef,
  fillValues,
  genericSlots,
  parseAugments,
  runeTier,
  statRefVariants,
  type Augment,
} from "./augments";

const rune = (over: Partial<Augment>): Augment => ({
  name: "Iron Rune",
  type: "Rune",
  level: 15,
  limit: null,
  limitId: null,
  bound: false,
  slots: [],
  ...over,
});

describe("runas e afins", () => {
  it("genérico de armadura vale para armaduras e escudos; peça igual some", () => {
    const cells = augmentCells(
      rune({
        slots: [
          {
            slot: "weapon",
            lines: ["16% increased Physical Damage"],
            bonded: [],
          },
          { slot: "wand", lines: ["40% increased Spell Damage"], bonded: [] },
          { slot: "staff", lines: ["40% increased Spell Damage"], bonded: [] },
          { slot: "armour", lines: ["+20 to maximum Life"], bonded: [] },
          { slot: "helmet", lines: ["+20 to maximum Life"], bonded: [] },
        ],
      }),
    );
    expect(cells.attack).toEqual([
      { slots: [], lines: ["16% increased Physical Damage"], bonded: [] },
    ]);
    expect(cells.caster).toEqual([
      {
        slots: ["wand", "staff"],
        lines: ["40% increased Spell Damage"],
        bonded: [],
      },
    ]);
    expect(cells.armour).toEqual([
      { slots: [], lines: ["+20 to maximum Life"], bonded: [] },
    ]);
    expect(cells.offhand).toEqual(cells.armour);
  });

  it("peça sem linhas herda as do genérico e mantém o vinculado próprio", () => {
    const cells = augmentCells(
      rune({
        name: "Lesser Robust Rune",
        slots: [
          { slot: "caster", lines: ["+6 to Strength"], bonded: [] },
          { slot: "wand", lines: [], bonded: ["+100 to Armour"] },
          { slot: "staff", lines: [], bonded: ["+100 to Armour"] },
        ],
      }),
    );
    expect(cells.caster).toEqual([
      { slots: [], lines: ["+6 to Strength"], bonded: [] },
      {
        slots: ["wand", "staff"],
        lines: ["+6 to Strength"],
        bonded: ["+100 to Armour"],
      },
    ]);
  });

  it("a linha genérica cobre as peças que as outras não listam", () => {
    const cell = [
      { slots: [], lines: ["a"], bonded: [] },
      { slots: ["wand", "staff"], lines: ["b"], bonded: [] },
    ];
    expect(genericSlots("caster", cell)).toEqual(["sceptre"]);
    expect(genericSlots("attack", cell)).toBeUndefined();
  });

  it("uma peça só vê a linha dela ou, sem ela, a genérica", () => {
    const cell = [
      { slots: [], lines: ["a"], bonded: [] },
      { slots: ["wand", "staff"], lines: ["b"], bonded: [] },
    ];
    expect(augmentCellForSlot(cell, "staff")).toEqual([
      { slots: [], lines: ["b"], bonded: [] },
    ]);
    expect(augmentCellForSlot(cell, "sceptre")).toEqual([cell[0]]);
    expect(augmentCellForSlot([cell[1]], "sceptre")).toEqual([]);
  });

  it("seções e ordem das runas por família e versão", () => {
    expect(runeTier("Greater Iron Rune")).toEqual({
      family: "Iron Rune",
      tier: 2,
    });
    expect(runeTier("Lesser Iron Rune")).toEqual({
      family: "Iron Rune",
      tier: 0,
    });
    expect(runeTier("Iron Rune")).toEqual({ family: "Iron Rune", tier: 1 });
    expect(augmentSection(rune({ limitId: "AncientAugment", limit: 1 }))).toBe(
      "ancient",
    );
    expect(
      augmentSection(rune({ limitId: "AldursLegacyLimit1", bound: true })),
    ).toBe("legacy");
    expect(augmentSection(rune({ bound: true }))).toBe("bound");
    expect(augmentSection(rune({ limit: 1 }))).toBe("runeSpecial");
    expect(augmentSection(rune({ type: "Idol" }))).toBe("idol");
    expect(augmentSection(rune({ name: "Aldur's Legacy" }))).toBe("other");
    const sections = augmentSections([
      rune({ name: "Perfect Iron Rune" }),
      rune({ name: "Lesser Iron Rune" }),
      rune({ name: "Body Rune" }),
      rune({ name: "Iron Rune" }),
      rune({ name: "Fox Idol", type: "Idol" }),
    ]);
    expect(sections.map((section) => section.id)).toEqual(["rune", "idol"]);
    expect(sections[0].augments.map((augment) => augment.name)).toEqual([
      "Body Rune",
      "Lesser Iron Rune",
      "Iron Rune",
      "Perfect Iron Rune",
    ]);
  });

  it("texto em inglês vira a referência do EE2 e volta com os números", () => {
    expect(englishStatRef("+80 to maximum Life")).toEqual({
      ref: "# to maximum Life",
      values: ["80"],
      plus: true,
    });
    expect(
      englishStatRef("Adds 6 to 10 Physical Damage to Attacks").values,
    ).toEqual(["6", "10"]);
    expect(englishStatRef("-20% to Chaos Resistance")).toEqual({
      ref: "#% to Chaos Resistance",
      values: ["-20"],
      plus: false,
    });
    expect(statRefVariants("#% reduced Effect of Curses on you")).toEqual([
      { ref: "#% reduced Effect of Curses on you", negate: false },
      { ref: "#% increased Effect of Curses on you", negate: true },
    ]);
    expect(fillValues("# de vida máxima", ["80"], true)).toBe(
      "+80 de vida máxima",
    );
    expect(
      fillValues("Adiciona de # a # de dano", ["6"], false),
    ).toBeUndefined();
  });

  it("o JSON gerado é lido inteiro", async () => {
    const { readFile } = await import("node:fs/promises");
    const json = await readFile(
      new URL(
        "../../../../public/ext-data/crafting/augments.json",
        import.meta.url,
      ),
      "utf8",
    );
    const parsed = parseAugments(json);
    expect(parsed.isOk()).toBe(true);
    const list = parsed._unsafeUnwrap();
    expect(list.length).toBeGreaterThan(200);

    // Toda linha de efeito cai em algum grupo de colunas.
    for (const augment of list) {
      const cells = augmentCells(augment);
      expect(Object.values(cells).some((cell) => cell.length)).toBe(true);
    }
  });
});
