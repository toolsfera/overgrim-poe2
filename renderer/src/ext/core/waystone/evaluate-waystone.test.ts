import { evaluateWaystone, type EvaluationContext } from "./evaluate-waystone";
import type { WaystonePreset, WaystoneWeights } from "./types";

const weights: WaystoneWeights = {
  patch: "test",
  value: {
    pointsPerTier: 2,
    properties: { packSize: 1, itemRarity: 0.5 },
    mods: { "#% increased Quantity of Items found in Map": 1 },
    bands: { mediumAt: 60, highAt: 120 },
  },
  danger: { properties: { monsterEffectiveness: 0.05 } },
  verdict: { cautionAtDanger: 3, skipAtDanger: 7 },
};

const base: WaystonePreset = {
  id: "base",
  axis: "base",
  name: { en: "Any build" },
  patch: "test",
  mods: [
    {
      statRef: "#% maximum Player Resistances",
      decision: "warning",
      severity: 2,
    },
  ],
};

const life: WaystonePreset = {
  id: "defense-life",
  axis: "defense",
  name: { en: "Life" },
  patch: "test",
  mods: [
    {
      statRef: "Players have #% less Recovery Rate of Life and Energy Shield",
      decision: "warning",
      severity: 3,
    },
    {
      statRef: "#% maximum Player Resistances",
      decision: "warning",
      severity: 1,
    },
  ],
};

const context = (overrides: EvaluationContext["overrides"] = []) => ({
  presets: [base, life],
  overrides,
  weights,
});

describe("evaluateWaystone", () => {
  it("waystone limpo: só valor, veredito rodar", () => {
    const result = evaluateWaystone(
      {
        tier: 15,
        properties: { packSize: 20, itemRarity: 40 },
        mods: [
          { statRef: "#% increased Quantity of Items found in Map", roll: 10 },
        ],
      },
      context(),
    );
    expect(result.verdict).toBe("run");
    expect(result.danger.score).toBe(0);
    // 15×2 + 20×1 + 40×0.5 + 10×1
    expect(result.value.score).toBe(80);
  });

  it("stat em dois presets conta uma vez, com a maior severidade", () => {
    const result = evaluateWaystone(
      {
        properties: {},
        mods: [{ statRef: "#% maximum Player Resistances", roll: -10 }],
      },
      context(),
    );
    expect(result.danger.hits).toEqual([
      {
        statRef: "#% maximum Player Resistances",
        roll: -10,
        decision: "warning",
        severity: 2,
        presetIds: ["base", "defense-life"],
        fromUser: false,
      },
    ]);
    expect(result.danger.score).toBe(2);
    expect(result.verdict).toBe("run");
  });

  it("soma severidades e efetividade dos monstros até 'cuidado'", () => {
    const result = evaluateWaystone(
      {
        properties: { monsterEffectiveness: 20 },
        mods: [
          {
            statRef:
              "Players have #% less Recovery Rate of Life and Energy Shield",
          },
        ],
      },
      context(),
    );
    // 3 (recovery) + 20×0.05 (efetividade)
    expect(result.danger.score).toBe(4);
    expect(result.verdict).toBe("caution");
  });

  it("danger acima do limite vira 'pular'", () => {
    const result = evaluateWaystone(
      {
        properties: { monsterEffectiveness: 40 },
        mods: [
          {
            statRef:
              "Players have #% less Recovery Rate of Life and Energy Shield",
          },
          { statRef: "#% maximum Player Resistances" },
        ],
      },
      context(),
    );
    expect(result.danger.score).toBe(7);
    expect(result.verdict).toBe("skip");
  });

  describe("ajustes do usuário", () => {
    it("'deadly' faz o veredito ser 'pular' mesmo sem score", () => {
      const result = evaluateWaystone(
        { properties: {}, mods: [{ statRef: "Monsters are Evasive" }] },
        context([{ statRef: "Monsters are Evasive", decision: "deadly" }]),
      );
      expect(result.verdict).toBe("skip");
      expect(result.danger.hits[0]).toMatchObject({
        decision: "deadly",
        fromUser: true,
        presetIds: [],
      });
    });

    it("'ignore' remove um stat dos presets", () => {
      const result = evaluateWaystone(
        {
          properties: {},
          mods: [{ statRef: "#% maximum Player Resistances" }],
        },
        context([
          { statRef: "#% maximum Player Resistances", decision: "ignore" },
        ]),
      );
      expect(result.danger.hits).toEqual([]);
      expect(result.verdict).toBe("run");
    });

    it("mudar a decisão mantém a severidade do preset quando não informada", () => {
      const result = evaluateWaystone(
        {
          properties: {},
          mods: [
            {
              statRef:
                "Players have #% less Recovery Rate of Life and Energy Shield",
            },
          ],
        },
        context([
          {
            statRef:
              "Players have #% less Recovery Rate of Life and Energy Shield",
            decision: "warning",
          },
        ]),
      );
      expect(result.danger.hits[0].severity).toBe(3);
    });
  });
});
