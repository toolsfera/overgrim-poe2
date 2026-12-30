import {
  listPublicDir,
  readKnownStats,
  readPublicFile,
} from "../../test-support/fixtures";
import {
  parseWaystonePreset,
  parseWaystoneWeights,
} from "./parse-waystone-data";

/**
 * Valida os JSONs padrão empacotados no app. Quando um patch do jogo renomear
 * um stat, estes testes apontam qual preset precisa ser revisado.
 */
const knownStats = readKnownStats();
const presetFiles = listPublicDir("ext-data/waystone/presets");
const presetIndex = JSON.parse(
  readPublicFile("ext-data/waystone/index.json"),
) as {
  presets: string[];
};

/** Mods de waystone são os stats que os dados do EE2 marcam com `fromAreaMods`. */
const isAreaMod = (ref: string) => knownStats.get(ref)?.fromAreaMods === true;

describe("presets padrão de waystone", () => {
  it("o índice lista exatamente os arquivos da pasta", () => {
    expect(presetIndex.presets.map((id) => `${id}.json`).sort()).toEqual(
      [...presetFiles].sort(),
    );
  });

  it("existe um preset base e pelo menos um de cada eixo", () => {
    const axes = presetFiles.map(
      (file) =>
        parseWaystonePreset(
          readPublicFile(`ext-data/waystone/presets/${file}`),
        )._unsafeUnwrap().axis,
    );
    expect(axes.filter((axis) => axis === "base")).toHaveLength(1);
    expect(axes).toContain("damage");
    expect(axes).toContain("defense");
  });

  it.each(presetFiles)("%s é válido e usa só mods de waystone", (file) => {
    const preset = parseWaystonePreset(
      readPublicFile(`ext-data/waystone/presets/${file}`),
    )._unsafeUnwrap();

    expect(`${preset.id}.json`).toBe(file);
    const refs = preset.mods.map((mod) => mod.statRef);
    expect(refs.filter((ref) => !knownStats.has(ref))).toEqual([]);
    expect(refs.filter((ref) => !isAreaMod(ref))).toEqual([]);
    expect(new Set(refs).size).toBe(refs.length);
  });
});

describe("pesos padrão de waystone", () => {
  it("são válidos e os stats de valor são mods de waystone", () => {
    const weights = parseWaystoneWeights(
      readPublicFile("ext-data/waystone/weights.json"),
    )._unsafeUnwrap();
    const refs = Object.keys(weights.value.mods);
    expect(refs.filter((ref) => !isAreaMod(ref))).toEqual([]);
  });
});
