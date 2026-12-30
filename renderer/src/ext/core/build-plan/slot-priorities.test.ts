import { describe, expect, it } from "vitest";
import { mergePriorities, priorityFor, statTemplate } from "./slot-priorities";
import { parseStatPriority } from "./stat-priority";

const priorities = [
  parseStatPriority(1, "Pseudo +#% total Resistance"),
  parseStatPriority(2, "+# to maximum Life"),
  parseStatPriority(3, "Pseudo +# total Attributes"),
  parseStatPriority(5, "Allies in your Presence deal #% increased Damage"),
];

describe("statTemplate", () => {
  it("troca faixas e números por #", () => {
    expect(statTemplate("+(10-15)% to Fire Resistance")).toBe(
      "#% to Fire Resistance",
    );
    expect(statTemplate("+#% to Fire Resistance")).toBe(
      "#% to Fire Resistance",
    );
  });
});

describe("priorityFor", () => {
  it("pseudo de resistência aceita qualquer resistência, menos de aliado", () => {
    expect(priorityFor("+#% to Chaos Resistance", priorities)?.rank).toBe(1);
    expect(
      priorityFor("+#% to Fire and Cold Resistances", priorities)?.rank,
    ).toBe(1);
    expect(
      priorityFor(
        "Allies in your Presence have +#% to all Elemental Resistances",
        priorities,
      ),
    ).toBeUndefined();
  });

  it("stat exato, com texto do PoB ou ref do trade", () => {
    expect(priorityFor("+(60-69) to maximum Life", priorities)?.rank).toBe(2);
    expect(priorityFor("+# to Strength and Dexterity", priorities)?.rank).toBe(
      3,
    );
    expect(
      priorityFor(
        "Allies in your Presence deal #% increased Damage",
        priorities,
      )?.rank,
    ).toBe(5);
    expect(priorityFor("#% increased Rarity of Items found", priorities)).toBe(
      undefined,
    );
  });

  it("mod de duas linhas vale pela melhor", () => {
    expect(
      priorityFor("+# to maximum Life\n+#% to Cold Resistance", priorities)
        ?.rank,
    ).toBe(1);
  });
});

describe("mergePriorities", () => {
  it("junta os anéis sem repetir e fica com o melhor lugar", () => {
    const merged = mergePriorities([
      {
        priorities: [
          parseStatPriority(1, "+# to maximum Life"),
          parseStatPriority(2, "Pseudo +#% total Resistance"),
        ],
      },
      undefined,
      {
        priorities: [
          parseStatPriority(1, "Pseudo +#% total Resistance"),
          parseStatPriority(3, "+# to Spirit"),
        ],
      },
    ]);
    expect(
      merged.map((priority) => [priority.rank, priority.template]),
    ).toEqual([
      [1, "# to maximum Life"],
      [1, "#% total Resistance"],
      [3, "# to Spirit"],
    ]);
  });
});
