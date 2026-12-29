import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalString,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
  type JsonObject,
} from "../shared/json-reader";

/**
 * O caminho por nível de cada tipo de build, para quem não tem a sua: gerado por
 * dev/game-data/build-paths.mjs, com os suportes na ordem medida no Path of Building.
 */
export interface PathSupport {
  name: string;
  /** Quanto somou na medição, em %. */
  gain: number;
}
export interface PathSkill {
  name: string;
  /** Para que serve ao lado da principal; a primeira da etapa é a principal e não tem. */
  why?: string;
  supports: PathSupport[];
}
export interface PathStage {
  /** Nível do personagem em que a etapa começa. */
  from: number;
  skills: PathSkill[];
}
export interface PathNotable {
  id: string;
  stats: string[];
}
export interface PathAscendancy {
  name: string;
  className: string;
  notable: PathNotable;
}
export interface BuildPath {
  stages: PathStage[];
  ascendancies: PathAscendancy[];
  /** Notáveis por classe, do mais perto ao mais longe do começo dela. */
  passives: Record<string, Array<PathNotable & { points: number }>>;
}

const strings = (obj: JsonObject, key: string, path: string): string[] =>
  optionalArray(obj, key, path).map((value, i) => {
    if (typeof value !== "string") {
      throw new FieldError(`${path}.${key}[${i}]`, "string");
    }

    return value;
  });
const objects = (obj: JsonObject, key: string, path: string) =>
  optionalArray(obj, key, path).map((value, i) => {
    const at = `${path}.${key}[${i}]`;
    return { at, value: asObject(value, at) };
  });

function readPath(raw: unknown, path: string): BuildPath {
  const root = asObject(raw, path);
  const passives = asObject(root.passives, `${path}.passives`);
  return {
    stages: objects(root, "stages", path).map(({ at, value }) => ({
      from: requiredNumber(value, "from", at),
      skills: objects(value, "skills", at).map(({ at, value }) => ({
        name: requiredString(value, "name", at),
        why: optionalString(value, "why", at),
        supports: objects(value, "supports", at).map(({ at, value }) => ({
          name: requiredString(value, "name", at),
          gain: requiredNumber(value, "gain", at),
        })),
      })),
    })),
    ascendancies: objects(root, "ascendancies", path).map(({ at, value }) => {
      const notable = asObject(value.notable, `${at}.notable`);
      return {
        name: requiredString(value, "name", at),
        className: requiredString(value, "className", at),
        notable: {
          id: requiredString(notable, "id", `${at}.notable`),
          stats: strings(notable, "stats", `${at}.notable`),
        },
      };
    }),
    passives: Object.fromEntries(
      Object.keys(passives).map((name) => [
        name,
        objects(passives, name, `${path}.passives`).map(({ at, value }) => ({
          id: requiredString(value, "id", at),
          points: requiredNumber(value, "points", at),
          stats: strings(value, "stats", at),
        })),
      ]),
    ),
  };
}

/** Os caminhos pelo id do modelo de build. */
export function parseBuildPaths(
  json: string,
): Result<Record<string, BuildPath>, JsonReadError> {
  return readJson(json, (raw) => {
    const paths = asObject(asObject(raw, "$").paths, "$.paths");
    return Object.fromEntries(
      Object.entries(paths).map(([id, path]) => [
        id,
        readPath(path, `$.paths.${id}`),
      ]),
    );
  });
}

/** Em que etapa o nível está; antes da primeira, vale ela. */
export const stageIndexAt = (
  stages: readonly PathStage[],
  level: number,
): number =>
  Math.max(0, stages.filter((stage) => stage.from <= level).length - 1);

/** O que muda ao chegar na etapa: habilidades que entram e saem, e suportes novos da principal. */
export function stageChanges(before: PathStage, after: PathStage) {
  const names = (stage: PathStage) => stage.skills.map((skill) => skill.name);
  const had = new Set(before.skills[0]?.supports.map((s) => s.name));
  const sameMain = before.skills[0]?.name === after.skills[0]?.name;
  return {
    enter: names(after).filter((name) => !names(before).includes(name)),
    leave: names(before).filter((name) => !names(after).includes(name)),
    supports: sameMain
      ? after.skills[0].supports.map((s) => s.name).filter((n) => !had.has(n))
      : [],
  };
}
