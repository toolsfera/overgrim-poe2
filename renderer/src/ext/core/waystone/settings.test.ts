import {
  applyOverrideChoice,
  DEFAULT_WAYSTONE_SETTINGS,
  readWaystoneSettings,
  selectActivePresets,
} from "./settings";
import type { WaystonePreset } from "./types";

const preset = (id: string, axis: WaystonePreset["axis"]): WaystonePreset => ({
  id,
  axis,
  name: { en: id },
  patch: "test",
  mods: [],
});

const all = [
  preset("base", "base"),
  preset("damage-minion", "damage"),
  preset("damage-caster", "damage"),
  preset("defense-life", "defense"),
];

describe("readWaystoneSettings", () => {
  it("valor ausente vira o padrão", () => {
    expect(readWaystoneSettings(undefined)).toEqual(DEFAULT_WAYSTONE_SETTINGS);
  });

  it("descarta campo a campo o que for inválido", () => {
    expect(
      readWaystoneSettings({
        damagePresetId: "damage-minion",
        defensePresetId: 42,
        overrides: [
          { statRef: "Monsters are Evasive", decision: "deadly" },
          { statRef: "x", decision: "talvez" },
          { statRef: "y", decision: "warning", severity: 9 },
        ],
      }),
    ).toEqual({
      damagePresetId: "damage-minion",
      defensePresetId: null,
      overrides: [{ statRef: "Monsters are Evasive", decision: "deadly" }],
    });
  });
});

describe("selectActivePresets", () => {
  it("sem escolha: só o base", () => {
    expect(
      selectActivePresets(all, DEFAULT_WAYSTONE_SETTINGS).map(
        (preset) => preset.id,
      ),
    ).toEqual(["base"]);
  });

  it("base + dano + defesa escolhidos", () => {
    const ids = selectActivePresets(all, {
      damagePresetId: "damage-caster",
      defensePresetId: "defense-life",
      overrides: [],
    }).map((preset) => preset.id);
    expect(ids).toEqual(["base", "damage-caster", "defense-life"]);
  });

  it("id que não existe mais é ignorado", () => {
    const ids = selectActivePresets(all, {
      damagePresetId: "damage-removido",
      defensePresetId: null,
      overrides: [],
    }).map((preset) => preset.id);
    expect(ids).toEqual(["base"]);
  });
});

describe("applyOverrideChoice", () => {
  const base = [
    { statRef: "a", decision: "ignore" as const },
    { statRef: "b", decision: "warning" as const, severity: 2 as const },
  ];

  it("troca o override do stat e preserva os demais", () => {
    expect(applyOverrideChoice(base, "a", "deadly")).toEqual([
      base[1],
      { statRef: "a", decision: "deadly" },
    ]);
  });

  it("'preset' remove o override", () => {
    expect(applyOverrideChoice(base, "b", "preset")).toEqual([base[0]]);
  });

  it("severidade só fica em warning", () => {
    expect(applyOverrideChoice([], "c", "warning", 3)).toEqual([
      { statRef: "c", decision: "warning", severity: 3 },
    ]);
    expect(applyOverrideChoice([], "c", "ignore", 3)).toEqual([
      { statRef: "c", decision: "ignore" },
    ]);
  });

  it("não muta a lista original", () => {
    const copy = structuredClone(base);
    applyOverrideChoice(base, "a", "preset");
    expect(base).toEqual(copy);
  });
});
