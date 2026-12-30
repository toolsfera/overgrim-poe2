import { describe, expect, it } from "vitest";
import type { BuildPlan } from "../build-plan/types";
import type { Gem } from "../reference/gems";
import {
  attributeOverflow,
  guideIncompatibility,
  isSpiritSkill,
  nextGemStageLevel,
  parseUncutGem,
  readyGemBuildHint,
  stepRole,
  supportCapacity,
  uncutGemSuggestions,
  type OverlayCardSummary,
} from "./gem-overlay";

const makeGem = (overrides: Partial<Gem> & { name: string }): Gem => ({
  type: overrides.support ? "Support" : "Spell",
  support: false,
  tags: [],
  weapons: [],
  str: 0,
  dex: 0,
  int: 0,
  tier: 1,
  groups: [],
  maxLevel: 20,
  family: null,
  description: null,
  skillTypes: [],
  minionTypes: [],
  require: [],
  exclude: [],
  ignoreMinionTypes: false,
  cannotBeSupported: false,
  ...overrides,
});

const GEMS = new Map<string, Gem>([
  ["Rage III", makeGem({ name: "Rage III", support: true, str: 100, tier: 5 })],
  [
    "Rapid Attacks II",
    makeGem({ name: "Rapid Attacks II", support: true, dex: 100, tier: 4 }),
  ],
  [
    "Feeding Frenzy II",
    makeGem({
      name: "Feeding Frenzy II",
      support: true,
      int: 100,
      tier: 4,
      require: ["CreatesMinion"],
      exclude: ["MinionsAreUndamagable"],
    }),
  ],
  [
    "Meat Shield II",
    makeGem({
      name: "Meat Shield II",
      support: true,
      str: 100,
      tier: 3,
      tags: ["Minion"],
    }),
  ],
  [
    "Minion Splash II",
    makeGem({
      name: "Minion Splash II",
      support: true,
      int: 100,
      tier: 5,
      tags: ["Minion", "AoE"],
    }),
  ],
  [
    "Arcane Surge",
    makeGem({ name: "Arcane Surge", support: true, int: 100, tier: 1 }),
  ],
  [
    "Ravenous Swarm",
    makeGem({
      name: "Ravenous Swarm",
      type: "Buff",
      tags: ["Persistent", "Minion"],
      tier: 5,
      skillTypes: ["CreatesMinion", "MinionsAreUndamagable"],
    }),
  ],
  [
    "Frost Bomb",
    makeGem({ name: "Frost Bomb", type: "Spell", tags: ["Cold"], tier: 1 }),
  ],
]);

describe("supportCapacity e attributeOverflow", () => {
  it("conta suportes ativos por atributo e alerta quando vai estourar", () => {
    const cap = supportCapacity(
      {
        stats: { strength: 45, dexterity: 35, intelligence: 110 },
        skills: [
          {
            enabled: true,
            gems: [
              {
                gemId: "S1",
                name: "Frost Bomb",
                level: 10,
                quality: 0,
                isSupport: false,
                enabled: true,
              },
              {
                gemId: "Sup1",
                name: "Rage III",
                level: 1,
                quality: 0,
                isSupport: true,
                enabled: true,
              },
              {
                gemId: "Sup2",
                name: "Meat Shield II",
                level: 1,
                quality: 0,
                isSupport: true,
                enabled: true,
              },
            ],
          },
        ],
      },
      GEMS,
    );
    expect(cap).toEqual({
      str: { used: 2, max: 9 },
      dex: { used: 0, max: 7 },
      int: { used: 0, max: 22 },
    });

    const fullStr = { ...cap, str: { used: 9, max: 9 } };
    expect(attributeOverflow("Arcane Surge", "Rage III", fullStr, GEMS)).toBe(
      "str",
    );
    // Trocar FOR por FOR não estoura a capacidade.
    expect(
      attributeOverflow("Meat Shield II", "Rage III", fullStr, GEMS),
    ).toBeNull();
    expect(
      attributeOverflow(undefined, "Rapid Attacks II", fullStr, GEMS),
    ).toBeNull();
  });
});

describe("stepRole", () => {
  it("classifica papéis sem mostrar 0% dano", () => {
    expect(stepRole({ kind: "swap", useless: true })).toBe("useless");
    expect(
      stepRole(
        { kind: "remove", useless: false },
        undefined,
        GEMS.get("Arcane Surge"),
      ),
    ).toBe("free_int");
    expect(stepRole({ kind: "upgrade", useless: false })).toBe("upgrade");
    expect(
      stepRole({ kind: "swap", useless: false }, GEMS.get("Meat Shield II")),
    ).toBe("survival");
    expect(
      stepRole({ kind: "swap", useless: false }, GEMS.get("Minion Splash II")),
    ).toBe("clear");
    expect(
      stepRole({ kind: "add", useless: false }, GEMS.get("Arcane Surge")),
    ).toBe("utility");
  });
});

describe("parseUncutGem e isSpiritSkill", () => {
  it("reconhece Uncut Skill, Spirit e Support com nível no item ou no nome", () => {
    expect(
      parseUncutGem({ info: { refName: "Uncut Support Gem" }, gemLevel: 4 }),
    ).toEqual({ kind: "support", level: 4 });
    expect(
      parseUncutGem({ info: { refName: "Uncut Skill Gem (Level 14)" } }),
    ).toEqual({ kind: "skill", level: 14 });
    expect(
      parseUncutGem({ info: { refName: "Uncut Spirit Gem" }, gemLevel: 7 }),
    ).toEqual({ kind: "spirit", level: 7 });
    expect(parseUncutGem({ info: { refName: "Iron Ring" } })).toBeNull();
  });

  it("identifica skills de espírito", () => {
    expect(isSpiritSkill(GEMS.get("Ravenous Swarm")!)).toBe(true);
    expect(isSpiritSkill(GEMS.get("Frost Bomb")!)).toBe(false);
    expect(isSpiritSkill(GEMS.get("Rage III")!)).toBe(false);
  });
});

describe("uncutGemSuggestions e readyGemBuildHint", () => {
  const cards: OverlayCardSummary[] = [
    {
      skillRef: "Ravenous Swarm",
      skillName: "Enxame Voraz",
      missing: true,
      steps: [],
    },
    {
      skillRef: "Frost Bomb",
      skillName: "Bomba Congelante",
      missing: false,
      steps: [
        {
          kind: "swap",
          takeRef: "Arcane Surge",
          putRef: "Feeding Frenzy II",
          gain: { damage: 52, life: 0, share: 52, own: true },
          role: "utility",
        },
        {
          kind: "add",
          putRef: "Rage III",
          gain: { damage: 10, life: 0, share: 10, own: true },
          role: "utility",
        },
      ],
    },
  ];

  it("filtra suportes até o nível da pedra bruta ordenados por ganho", () => {
    const out = uncutGemSuggestions(
      { kind: "support", level: 4 },
      { cards, lowGems: [], gems: GEMS },
    );
    expect(out.map((suggestion) => suggestion.gemRef)).toEqual([
      "Feeding Frenzy II",
    ]);
  });

  it("filtra skills de espírito faltando e skills de habilidade para subir nível", () => {
    const spirit = uncutGemSuggestions(
      { kind: "spirit", level: 10 },
      {
        cards,
        lowGems: [{ ref: "Frost Bomb", name: "Bomba Congelante", now: 8 }],
        gems: GEMS,
      },
    );
    expect(
      spirit.map((suggestion) => [suggestion.kind, suggestion.gemRef]),
    ).toEqual([["new-skill", "Ravenous Swarm"]]);

    const skill = uncutGemSuggestions(
      { kind: "skill", level: 14 },
      {
        cards,
        lowGems: [{ ref: "Frost Bomb", name: "Bomba Congelante", now: 8 }],
        gems: GEMS,
      },
    );
    expect(
      skill.map((suggestion) => [suggestion.kind, suggestion.gemRef]),
    ).toEqual([["level-up", "Frost Bomb"]]);
  });

  it("indica se uma gema pronta entra na build, está equipada ou está fora", () => {
    const character = {
      skills: [
        {
          enabled: true,
          gems: [
            {
              gemId: "S1",
              name: "Frost Bomb",
              level: 10,
              quality: 0,
              isSupport: false,
              enabled: true,
            },
          ],
        },
      ],
    };
    expect(
      readyGemBuildHint("Feeding Frenzy II", { cards, character }),
    ).toMatchObject({
      status: "needed",
      skillName: "Bomba Congelante",
      replacesRef: "Arcane Surge",
    });
    expect(readyGemBuildHint("Frost Bomb", { cards, character })).toEqual({
      status: "equipped",
      skillName: "Frost Bomb",
    });
    expect(readyGemBuildHint("Rage III", { cards, character })).toMatchObject({
      status: "needed",
      skillName: "Bomba Congelante",
    });
    expect(readyGemBuildHint("Meat Shield II", { cards, character })).toEqual({
      status: "outside",
    });
  });
});

describe("nextGemStageLevel", () => {
  it("devolve o próximo nível em que as gemas mudam ou null na etapa final", () => {
    const plan: BuildPlan = {
      name: "Teste",
      passives: [],
      slots: [],
      gems: [
        {
          gemId: "SkillA",
          metadataPath: "Metadata/Items/Gems/SkillA",
          levels: { min: 1, max: 64 },
          supports: [],
        },
        {
          gemId: "SkillB",
          metadataPath: "Metadata/Items/Gems/SkillB",
          levels: { min: 65, max: 100 },
          supports: [],
        },
      ],
    };
    expect(nextGemStageLevel(plan, 60)).toBe(65);
    expect(nextGemStageLevel(plan, 70)).toBeNull();
    expect(nextGemStageLevel(undefined, 60)).toBeNull();
  });

  it("detecta suporte incompatível com lacaios indestrutíveis (Enxame Voraz + Frenesi Voraz II)", () => {
    expect(
      guideIncompatibility("Ravenous Swarm", "Feeding Frenzy II", GEMS),
    ).toBe("undamageable_minions");
    expect(
      guideIncompatibility("Ravenous Swarm", "Minion Splash II", GEMS),
    ).toBeUndefined();
  });
});
