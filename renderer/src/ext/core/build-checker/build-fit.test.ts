import { describe, expect, it } from "vitest";
import type { Finding } from "./fundamentals";
import type { CharacterSnapshot } from "./types";
import type { Gem } from "../reference/gems";
import {
  buildFit,
  buildGemTags,
  fitWeight,
  type BuildForFit,
} from "./build-fit";
import { parseStatPriority } from "../build-plan/stat-priority";

const character = {
  level: 81,
  stats: { life: 1477, spiritUnreserved: -30 },
  skills: [],
} as unknown as CharacterSnapshot;

const findings: Finding[] = [
  {
    kind: "elemental-res-below-cap",
    area: "resistances",
    priority: 3,
    params: { element: "lightning", value: 60, missing: 15, cap: 75 },
  },
  {
    kind: "pool-low",
    area: "pool",
    priority: 3,
    params: { pool: 1477, expected: 3280, life: 1477, energyShield: 0 },
  },
];

const build: BuildForFit = {
  character,
  findings,
  gemTags: new Map([
    ["Raging Spirits", ["Minion", "Spell", "Fire"]],
    ["Galvanic Shards", ["Projectile", "Lightning", "Attack"]],
  ]),
};

describe("buildFit", () => {
  it("marca resistência que falta, vida, espírito e nível de gemas", () => {
    const lines = buildFit(
      [
        {
          label: "+30% to Lightning Resistance",
          refs: ["+#% to Lightning Resistance"],
        },
        {
          label: "+12% to all Elemental Resistances",
          refs: ["+#% to all Elemental Resistances"],
        },
        { label: "+80 to maximum Life", refs: ["+# to maximum Life"] },
        { label: "+30 to Spirit", refs: ["+# to Spirit"] },
        {
          label: "+2 to Level of all Minion Skills",
          refs: ["+# to Level of all Minion Skills"],
        },
        { label: "+20% to Fire Resistance", refs: ["+#% to Fire Resistance"] },
        {
          label: "+1 to Level of all Cold Spell Skills",
          refs: ["+# to Level of all Cold Spell Skills"],
        },
      ],
      build,
    );
    expect(
      lines.map((line) => [
        line.label,
        line.reasons.map((reason) => reason.kind),
      ]),
    ).toEqual([
      ["+30% to Lightning Resistance", ["res"]],
      ["+12% to all Elemental Resistances", ["res"]],
      ["+80 to maximum Life", ["pool"]],
      ["+30 to Spirit", ["spirit"]],
      ["+2 to Level of all Minion Skills", ["gem-level"]],
    ]);
    expect(lines[4].reasons[0]).toEqual({
      kind: "gem-level",
      gems: ["Raging Spirits"],
    });
  });

  it("não conta stat de aliado, inimigo ou penetração; ES local conta", () => {
    const lines = buildFit(
      [
        {
          label:
            "Allies in your Presence have +6% to all Elemental Resistances",
          refs: [
            "Allies in your Presence have +#% to all Elemental Resistances",
          ],
        },
        {
          label: "Damage Penetrates 10% Lightning Resistance",
          refs: ["Damage Penetrates #% Lightning Resistance"],
        },
        {
          label: "20% increased Energy Shield Recharge Rate",
          refs: ["#% increased Energy Shield Recharge Rate"],
        },
        {
          label: "40% increased Armour and Energy Shield",
          refs: ["#% increased Armour and Energy Shield"],
        },
      ],
      build,
    );
    expect(
      lines.map((line) => [
        line.label,
        line.reasons.map((reason) => reason.kind),
      ]),
    ).toEqual([["40% increased Armour and Energy Shield", ["pool"]]]);
  });

  it("stat pedido pelo guia conta, até de aliado; prioridade vem antes", () => {
    const lines = buildFit(
      [
        {
          label: "Allies in your Presence deal 20% increased Damage",
          refs: ["Allies in your Presence deal #% increased Damage"],
        },
        {
          label: "+30% to Lightning Resistance",
          refs: ["+#% to Lightning Resistance"],
        },
        { label: "+20 to Intelligence", refs: ["+# to Intelligence"] },
      ],
      {
        ...build,
        priorities: [
          parseStatPriority(1, "Pseudo +#% total Resistance"),
          parseStatPriority(
            5,
            "Allies in your Presence deal #% increased Damage",
          ),
        ],
      },
    );
    expect(lines.map((line) => [line.label, line.reasons])).toEqual([
      [
        "Allies in your Presence deal 20% increased Damage",
        [
          {
            kind: "priority",
            rank: 5,
            text: "Allies in your Presence deal #% increased Damage",
          },
        ],
      ],
      [
        "+30% to Lightning Resistance",
        [
          { kind: "priority", rank: 1, text: "Pseudo +#% total Resistance" },
          { kind: "res", element: "lightning", missing: 15 },
        ],
      ],
    ]);
  });

  it("sem lacunas na build, nada encaixa além de nível de gema", () => {
    const lines = buildFit(
      [{ label: "+80 to maximum Life", refs: ["+# to maximum Life"] }],
      {
        ...build,
        findings: [],
        character: { ...character, stats: {} } as CharacterSnapshot,
      },
    );
    expect(lines).toEqual([]);
  });
});

describe("buildGemTags", () => {
  it("só gemas ativas ligadas, com tipo, tags e tipos de habilidade", () => {
    const gem = (name: string, tags: string[]) =>
      ({ name, type: "Spell", tags, skillTypes: ["Minion"] }) as unknown as Gem;
    const char = {
      level: 30,
      stats: {},
      items: [],
      skills: [
        {
          enabled: true,
          gems: [
            { name: "Raise Zombie", enabled: true, isSupport: false },
            { name: "Brutality", enabled: true, isSupport: true },
            { name: "Firebolt", enabled: false, isSupport: false },
          ],
        },
        {
          enabled: false,
          gems: [{ name: "Spark", enabled: true, isSupport: false }],
        },
      ],
    } as unknown as CharacterSnapshot;
    const tags = buildGemTags(char, [
      gem("Raise Zombie", ["Minion"]),
      gem("Firebolt", ["Fire"]),
      gem("Spark", ["Lightning"]),
    ]);
    expect([...tags]).toEqual([
      ["Raise Zombie", ["Spell", "Minion", "Minion"]],
    ]);
  });
});

describe("perdas", () => {
  const build = {
    character,
    findings,
    gemTags: new Map(),
  } as unknown as BuildForFit;
  const fit = (label: string, ref: string) =>
    buildFit([{ label, refs: [ref] }], build).length;

  it("não conta um número negativo como ganho", () => {
    expect(fit("15% de vida máxima", "#% more maximum Life")).toBe(1);
    expect(fit("-15% de vida máxima", "#% more maximum Life")).toBe(0);
    expect(fit("+(10-20) to maximum Life", "+# to maximum Life")).toBe(1);
  });
  it("não conta vida convertida em outra coisa", () => {
    const ref = "Gain #% of maximum Life as Extra maximum Runic Ward";
    expect(fit("Ganha 15% de vida máxima como Salvaguarda", ref)).toBe(0);
  });
});

describe("fitWeight", () => {
  it("pesa a primeira prioridade do guia mais que as outras", () => {
    const priority = (rank: number) =>
      ({ kind: "priority", rank, text: "" }) as const;
    expect(fitWeight([priority(1)])).toBeGreaterThan(fitWeight([priority(2)]));
    expect(fitWeight([priority(2), priority(4)])).toBe(0.75);
    expect(fitWeight([])).toBe(0);
  });
});
