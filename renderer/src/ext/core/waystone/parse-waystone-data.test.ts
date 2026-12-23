import {
  parseWaystonePreset,
  parseWaystoneWeights,
} from "./parse-waystone-data";

const validPreset = {
  id: "damage-test",
  axis: "damage",
  name: { en: "Test" },
  patch: "0.4",
  mods: [{ statRef: "Monsters are Evasive", decision: "warning", severity: 2 }],
};

const validWeights = {
  patch: "0.4",
  value: {
    pointsPerTier: 2,
    properties: { packSize: 1 },
    mods: {},
    bands: { mediumAt: 60, highAt: 120 },
  },
  danger: { properties: {} },
  verdict: { cautionAtDanger: 3, skipAtDanger: 7 },
};

const presetWith = (patch: object) =>
  parseWaystonePreset(JSON.stringify({ ...validPreset, ...patch }));

describe("parseWaystonePreset", () => {
  it("lê um preset válido", () => {
    expect(presetWith({})._unsafeUnwrap().mods[0]).toEqual({
      statRef: "Monsters are Evasive",
      decision: "warning",
      severity: 2,
      note: undefined,
    });
  });

  it("recusa eixo desconhecido", () => {
    expect(presetWith({ axis: "offense" })._unsafeUnwrapErr()).toEqual({
      kind: "invalid-field",
      path: "$.axis",
      expected: "base | damage | defense",
    });
  });

  it("recusa severidade fora de 1–3, apontando o mod", () => {
    const mods = [{ statRef: "x", decision: "warning", severity: 5 }];
    expect(presetWith({ mods })._unsafeUnwrapErr()).toMatchObject({
      path: "$.mods[0].severity",
    });
  });
});

describe("parseWaystoneWeights", () => {
  const weightsWith = (patch: object) =>
    parseWaystoneWeights(JSON.stringify({ ...validWeights, ...patch }));

  it("lê pesos válidos", () => {
    expect(weightsWith({})._unsafeUnwrap().value.properties).toEqual({
      packSize: 1,
    });
  });

  it("recusa propriedade desconhecida", () => {
    const value = { ...validWeights.value, properties: { quantidade: 1 } };
    expect(weightsWith({ value })._unsafeUnwrapErr()).toMatchObject({
      path: "$.value.properties.quantidade",
    });
  });

  it("recusa limite de cuidado maior que o de pular", () => {
    const verdict = { cautionAtDanger: 9, skipAtDanger: 7 };
    expect(weightsWith({ verdict })._unsafeUnwrapErr()).toMatchObject({
      path: "$.verdict.cautionAtDanger",
    });
  });

  it("recusa faixas de valor fora de ordem", () => {
    const value = {
      ...validWeights.value,
      bands: { mediumAt: 200, highAt: 120 },
    };
    expect(weightsWith({ value })._unsafeUnwrapErr()).toMatchObject({
      path: "$.value.bands.mediumAt",
    });
  });
});
