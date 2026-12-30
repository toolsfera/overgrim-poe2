import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumber,
  optionalString,
  readJson,
  requiredString,
  type JsonObject,
} from "../shared/json-reader";
import type { LevelRange } from "../shared/level-range";
import type {
  BuildPlan,
  BuildPlanError,
  PlannedGem,
  PlannedPassive,
  PlannedSlot,
  PlannedSupport,
} from "./types";

/**
 * Lê o conteúdo de um arquivo `.build.json`.
 *
 * É rígido na estrutura (um campo presente com tipo errado é erro) e tolerante
 * no resto: campos desconhecidos são ignorados e listas ausentes viram listas vazias,
 * porque cada site exporta só o que usa.
 */
export function parseBuildPlan(
  json: string,
): Result<BuildPlan, BuildPlanError> {
  return readJson(json, readBuildPlan);
}

function readBuildPlan(raw: unknown): BuildPlan {
  const root = asObject(raw, "$");
  return {
    name: requiredString(root, "name", "$"),
    author: optionalString(root, "author", "$"),
    link: optionalString(root, "link", "$"),
    descriptionText: optionalString(root, "description", "$"),
    ascendancyId: optionalString(root, "ascendancy", "$"),
    passives: optionalArray(root, "passives", "$").map(readPassive),
    gems: optionalArray(root, "skills", "$").map(readGem),
    slots: optionalArray(root, "inventory_slots", "$").map(readSlot),
  };
}

function readPassive(raw: unknown, index: number): PlannedPassive {
  const path = `$.passives[${index}]`;
  const obj = asObject(raw, path);
  return {
    nodeId: requiredString(obj, "id", path),
    levels: readLevelRange(obj, path),
    noteText: optionalString(obj, "additional_text", path),
  };
}

function readGem(raw: unknown, index: number): PlannedGem {
  const path = `$.skills[${index}]`;
  const obj = asObject(raw, path);
  const metadataPath = requiredString(obj, "id", path);
  return {
    gemId: gemIdFromMetadataPath(metadataPath),
    metadataPath,
    levels: readLevelRange(obj, path),
    supports: optionalArray(obj, "support_skills", path).map((support, i) =>
      readSupport(support, `${path}.support_skills[${i}]`),
    ),
  };
}

function readSupport(raw: unknown, path: string): PlannedSupport {
  const obj = asObject(raw, path);
  const metadataPath = requiredString(obj, "id", path);
  return {
    gemId: gemIdFromMetadataPath(metadataPath),
    metadataPath,
    levels: readLevelRange(obj, path),
  };
}

function readSlot(raw: unknown, index: number): PlannedSlot {
  const path = `$.inventory_slots[${index}]`;
  const obj = asObject(raw, path);
  return {
    inventoryId: requiredString(obj, "inventory_id", path),
    x: optionalNumber(obj, "slot_x", path) ?? 0,
    y: optionalNumber(obj, "slot_y", path) ?? 0,
    uniqueName: optionalString(obj, "unique_name", path),
    levels: readLevelRange(obj, path),
    noteText: optionalString(obj, "additional_text", path),
  };
}

/**
 * O mesmo arquivo mistura `Metadata/Items/Gem/` e `Metadata/Items/Gems/`;
 * o nome final é o que identifica a gema.
 */
export function gemIdFromMetadataPath(metadataPath: string): string {
  const lastSlash = metadataPath.lastIndexOf("/");
  return metadataPath.slice(lastSlash + 1);
}

function readLevelRange(obj: JsonObject, parentPath: string): LevelRange {
  const path = `${parentPath}.level_interval`;
  const value = obj.level_interval;
  const isPair =
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((count) => Number.isInteger(count));

  if (!isPair) {
    throw new FieldError(path, "[min, max] integers");
  }

  const [min, max] = value as [number, number];

  if (min > max) {
    throw new FieldError(path, "min <= max");
  }

  return { min, max };
}
