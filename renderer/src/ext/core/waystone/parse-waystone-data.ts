import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumberRecord,
  optionalString,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonObject,
  type JsonReadError,
} from "../shared/json-reader";
import type {
  LocalizedText,
  PresetMod,
  Severity,
  WaystonePreset,
  WaystoneProperty,
  WaystoneWeights,
} from "./types";

const AXES = ["base", "damage", "defense"] as const;
const DECISIONS = ["deadly", "warning"] as const;
const PROPERTIES: readonly WaystoneProperty[] = [
  "packSize",
  "itemRarity",
  "magicMonsters",
  "rareMonsters",
  "waystoneDropChance",
  "monsterRarity",
  "monsterEffectiveness",
  "revives",
];

/** Lê um arquivo de preset (padrão ou editado pelo usuário). */
export function parseWaystonePreset(
  json: string,
): Result<WaystonePreset, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    return {
      id: requiredString(root, "id", "$"),
      axis: requiredOneOf(root, "axis", "$", AXES),
      name: readLocalizedText(root.name, "$.name"),
      patch: requiredString(root, "patch", "$"),
      mods: optionalArray(root, "mods", "$").map(readPresetMod),
    };
  });
}

/** Lê o arquivo de pesos dos scores e limiares do veredito. */
export function parseWaystoneWeights(
  json: string,
): Result<WaystoneWeights, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const value = asObject(root.value, "$.value");
    const danger = asObject(root.danger, "$.danger");
    const verdict = asObject(root.verdict, "$.verdict");
    const bands = asObject(value.bands, "$.value.bands");

    const weights: WaystoneWeights = {
      patch: requiredString(root, "patch", "$"),
      value: {
        pointsPerTier: requiredNumber(value, "pointsPerTier", "$.value"),
        properties: readPropertyWeights(value, "$.value"),
        mods: optionalNumberRecord(value, "mods", "$.value"),
        bands: {
          mediumAt: requiredNumber(bands, "mediumAt", "$.value.bands"),
          highAt: requiredNumber(bands, "highAt", "$.value.bands"),
        },
      },
      danger: { properties: readPropertyWeights(danger, "$.danger") },
      verdict: {
        cautionAtDanger: requiredNumber(
          verdict,
          "cautionAtDanger",
          "$.verdict",
        ),
        skipAtDanger: requiredNumber(verdict, "skipAtDanger", "$.verdict"),
      },
    };

    if (weights.verdict.cautionAtDanger > weights.verdict.skipAtDanger) {
      throw new FieldError(
        "$.verdict.cautionAtDanger",
        "value <= skipAtDanger",
      );
    }

    if (weights.value.bands.mediumAt > weights.value.bands.highAt) {
      throw new FieldError("$.value.bands.mediumAt", "value <= highAt");
    }

    return weights;
  });
}

function readPresetMod(raw: unknown, index: number): PresetMod {
  const path = `$.mods[${index}]`;
  const obj = asObject(raw, path);
  const severity = requiredNumber(obj, "severity", path);

  if (![1, 2, 3].includes(severity)) {
    throw new FieldError(`${path}.severity`, "1 | 2 | 3");
  }

  return {
    statRef: requiredString(obj, "statRef", path),
    decision: requiredOneOf(obj, "decision", path, DECISIONS),
    severity: severity as Severity,
    note:
      obj.note === undefined
        ? undefined
        : readLocalizedText(obj.note, `${path}.note`),
  };
}

function readLocalizedText(raw: unknown, path: string): LocalizedText {
  const obj = asObject(raw, path);
  return {
    en: requiredString(obj, "en", path),
    pt: optionalString(obj, "pt", path),
  };
}

function readPropertyWeights(
  obj: JsonObject,
  path: string,
): Partial<Record<WaystoneProperty, number>> {
  const record = optionalNumberRecord(obj, "properties", path);

  for (const key of Object.keys(record)) {
    if (!PROPERTIES.includes(key as WaystoneProperty)) {
      throw new FieldError(`${path}.properties.${key}`, PROPERTIES.join(" | "));
    }
  }

  return record as Partial<Record<WaystoneProperty, number>>;
}
