import { readFixture } from "../../test-support/fixtures";
import { parseBuildPlan } from "./parse-build-plan";
import { extractSlotRecommendation, parseStatPriority } from "./stat-priority";

describe("extractSlotRecommendation", () => {
  const plan = parseBuildPlan(
    readFixture("build-plans/synthetic-minions.build.json"),
  )._unsafeUnwrap();
  const noteOf = (inventoryId: string) =>
    plan.slots.find((slot) => slot.inventoryId === inventoryId)!.noteText!;

  it("lê base e prioridades de um slot comum", () => {
    const helm = extractSlotRecommendation(noteOf("Helm1"));
    expect(helm.baseType).toBe("Twig Circlet");
    expect(helm.attributeHint).toBeUndefined();
    expect(helm.priorities.map((priority) => priority.template)).toEqual([
      "# to Level of all Minion Skills",
      "#% total Resistance",
      "# to maximum Life",
      "# to maximum Energy Shield",
      "#% increased Energy Shield",
      "# to Intelligence",
    ]);
    expect(helm.priorities[1]).toMatchObject({
      rank: 2,
      isPseudo: true,
      isLocal: false,
    });
    expect(helm.priorities[3]).toMatchObject({
      isPseudo: false,
      isLocal: true,
    });
  });

  it("lê base com dica de atributo dentro de marcação colorida", () => {
    const boots = extractSlotRecommendation(noteOf("Boots1"));
    expect(boots.baseType).toBe("Lattice Sandals");
    expect(boots.attributeHint).toBe("Int");
    expect(boots.priorities[0].ranges).toEqual([{ min: 20, max: 30 }]);
  });

  it("dica de atributo dupla (Str/Int)", () => {
    const shield = extractSlotRecommendation(
      "Emblem Crest Shield (Str/Int Base)",
    );
    expect(shield.baseType).toBe("Emblem Crest Shield");
    expect(shield.attributeHint).toBe("Str/Int");
  });

  it("nota de linha única é a base (frascos e charms)", () => {
    const charm = plan.slots.find(
      (slot) => slot.inventoryId === "Trinket1" && slot.x === 2,
    )!;
    expect(extractSlotRecommendation(charm.noteText!)).toEqual({
      baseType: "Staunching Charm",
      priorities: [],
    });
  });

  it("texto livre de outro site não gera base nem prioridades", () => {
    expect(
      extractSlotRecommendation("Use any good rare.\nPrefer life and resists."),
    ).toEqual({ priorities: [] });
  });
});

describe("parseStatPriority", () => {
  it.each([
    ["+100 to Spirit", "# to Spirit", []],
    [
      "+(10-20)% to all Elemental Resistances",
      "#% to all Elemental Resistances",
      [{ min: 10, max: 20 }],
    ],
    [
      "Adds (10-18) to (17-31) Physical Damage (local)",
      "Adds # to # Physical Damage",
      [
        { min: 10, max: 18 },
        { min: 17, max: 31 },
      ],
    ],
    [
      "+(1-2) to Level of all Minion Skills",
      "# to Level of all Minion Skills",
      [{ min: 1, max: 2 }],
    ],
  ])("%s", (text, template, ranges) => {
    const priority = parseStatPriority(1, text);
    expect(priority.template).toBe(template);
    expect(priority.ranges).toEqual(ranges);
    expect(priority.text).toBe(text);
  });
});
