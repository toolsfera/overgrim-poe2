import type { Result } from "neverthrow";
import { localizedField } from "../lore/lore";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumber,
  optionalString,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonObject,
  type JsonReadError,
} from "../shared/json-reader";
import type { LocalizedText } from "../waystone/types";

/**
 * Os textos podem citar um item pelo nome em inglês, `[[Origin Spark]]`, e destacar um lugar ou
 * uma missão com `*asteriscos*` (ver `textParts`).
 */
export interface EndgameObjective {
  id: string;
  group: ObjectiveGroup;
  name: LocalizedText;
  do: LocalizedText;
  /** Ícone em images/ext/endgame. */
  art: string;
  gives?: LocalizedText;
  /** Itens que a missão dá, pelo nome em inglês. */
  items: string[];
  /** Começo do id das áreas (minúsculas, como no log) que mostram que o personagem chegou lá. */
  seen: string[];
  boss?: string;
  mechanic?: string;
}
export const OBJECTIVE_GROUPS = [
  "path",
  "permanent",
  "leagues",
  "masters",
] as const;
export type ObjectiveGroup = (typeof OBJECTIVE_GROUPS)[number];

export interface EndgameBoss {
  id: string;
  name: LocalizedText;
  arena: LocalizedText;
  areas: string[];
  level?: number;
  steps: LocalizedText[];
  keys: { item: string; count: number }[];
  /** Como lutar de novo. */
  repeat: LocalizedText;
  uniques: string[];
  mechanic?: string;
  /** O que ele dá para a árvore do Atlas. */
  atlas?: LocalizedText;
  note?: LocalizedText;
}

export interface AscendancyTrial {
  /** Total de pontos depois dela: 2, 4, 6 ou 8. */
  points: number;
  ways: { trial: LocalizedText; key: string; how: LocalizedText }[];
}

export interface EndgameTip {
  id: string;
  name: LocalizedText;
  points: LocalizedText[];
  art?: string;
  item?: string;
}

export interface EndgameData {
  /** Versão do jogo em que os textos foram conferidos. */
  patch: string;
  reviewedAt: string;
  objectives: EndgameObjective[];
  bosses: EndgameBoss[];
  trials: AscendancyTrial[];
  tips: EndgameTip[];
  /** Mapas que acabam na primeira morte. */
  oneTry: LocalizedText[];
}

export interface LeagueMechanic {
  id: string;
  /** Da liga atual, com árvore própria no Atlas, ou conteúdo que aparece ao acaso. */
  kind: MechanicKind;
  name: LocalizedText;
  what: LocalizedText;
  steps: LocalizedText[];
  care: LocalizedText[];
  rewards: { note: LocalizedText; items: string[] }[];
  /** Passivas do Atlas que rendem mais nela. */
  passives: { name: LocalizedText; effect: LocalizedText }[];
  more: { title: LocalizedText; points: LocalizedText[] }[];
  tablet?: string;
  boss?: string;
}
export const MECHANIC_KINDS = ["league", "core", "extra"] as const;
export type MechanicKind = (typeof MECHANIC_KINDS)[number];

export interface MechanicsData {
  patch: string;
  reviewedAt: string;
  mechanics: LeagueMechanic[];
}

type Read<T> = (obj: JsonObject, path: string) => T;

function list<T>(obj: JsonObject, key: string, path: string, read: Read<T>) {
  return optionalArray(obj, key, path).map((raw, i) => {
    const at = `${path}.${key}[${i}]`;
    return read(asObject(raw, at), at);
  });
}
const strings = (obj: JsonObject, key: string, path: string) =>
  optionalArray(obj, key, path).map((value, i) => {
    if (typeof value !== "string")
      throw new FieldError(`${path}.${key}[${i}]`, "string");
    return value;
  });
/** Aqui os dois idiomas são obrigatórios: a tela mostra um e, nos nomes, os dois. */
function both(obj: JsonObject, key: string, path: string): LocalizedText {
  const text = localizedField(obj, key, path);
  if (!text.pt) throw new FieldError(`${path}.${key}.pt`, "string");
  return text;
}
const texts = (obj: JsonObject, key: string, path: string) =>
  list(obj, key, path, (raw, at) => both({ text: raw }, "text", at));
const maybe = (obj: JsonObject, key: string, path: string) =>
  obj[key] ? both(obj, key, path) : undefined;

export function parseEndgame(json: string): Result<EndgameData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    return {
      patch: requiredString(root, "patch", "$"),
      reviewedAt: requiredString(root, "reviewedAt", "$"),
      objectives: list(root, "objectives", "$", (o, at) => ({
        id: requiredString(o, "id", at),
        group: requiredOneOf(o, "group", at, OBJECTIVE_GROUPS),
        name: both(o, "name", at),
        do: both(o, "do", at),
        art: requiredString(o, "art", at),
        gives: maybe(o, "gives", at),
        items: strings(o, "items", at),
        seen: strings(o, "seen", at),
        boss: optionalString(o, "boss", at),
        mechanic: optionalString(o, "mechanic", at),
      })),
      bosses: list(root, "bosses", "$", (b, at) => ({
        id: requiredString(b, "id", at),
        name: both(b, "name", at),
        arena: both(b, "arena", at),
        areas: strings(b, "areas", at),
        level: optionalNumber(b, "level", at),
        steps: texts(b, "steps", at),
        keys: list(b, "keys", at, (k, kAt) => ({
          item: requiredString(k, "item", kAt),
          count: requiredNumber(k, "count", kAt),
        })),
        repeat: both(b, "repeat", at),
        uniques: strings(b, "uniques", at),
        mechanic: optionalString(b, "mechanic", at),
        atlas: maybe(b, "atlas", at),
        note: maybe(b, "note", at),
      })),
      trials: list(root, "trials", "$", (t, at) => ({
        points: requiredNumber(t, "points", at),
        ways: list(t, "ways", at, (w, wAt) => ({
          trial: both(w, "trial", wAt),
          key: requiredString(w, "key", wAt),
          how: both(w, "how", wAt),
        })),
      })),
      tips: list(root, "tips", "$", (t, at) => ({
        id: requiredString(t, "id", at),
        name: both(t, "name", at),
        points: texts(t, "points", at),
        art: optionalString(t, "art", at),
        item: optionalString(t, "item", at),
      })),
      oneTry: texts(root, "oneTry", "$"),
    };
  });
}

export function parseMechanics(
  json: string,
): Result<MechanicsData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    return {
      patch: requiredString(root, "patch", "$"),
      reviewedAt: requiredString(root, "reviewedAt", "$"),
      mechanics: list(root, "mechanics", "$", (m, at) => ({
        id: requiredString(m, "id", at),
        kind: requiredOneOf(m, "kind", at, MECHANIC_KINDS),
        name: both(m, "name", at),
        what: both(m, "what", at),
        steps: texts(m, "steps", at),
        care: texts(m, "care", at),
        rewards: list(m, "rewards", at, (r, rAt) => ({
          note: both(r, "note", rAt),
          items: strings(r, "items", rAt),
        })),
        passives: list(m, "passives", at, (p, pAt) => ({
          name: both(p, "name", pAt),
          effect: both(p, "effect", pAt),
        })),
        more: list(m, "more", at, (x, xAt) => ({
          title: both(x, "title", xAt),
          points: texts(x, "points", xAt),
        })),
        tablet: optionalString(m, "tablet", at),
        boss: optionalString(m, "boss", at),
      })),
    };
  });
}

export type TextPart = { kind: "text" | "strong" | "item"; text: string };

/** Separa o texto comum, os `*destaques*` e os `[[itens]]`. */
export function textParts(text: string): TextPart[] {
  return text
    .split(/(\[\[[^\]]+\]\]|\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("[[")
        ? { kind: "item", text: part.slice(2, -2) }
        : /^\*.+\*$/.test(part)
          ? { kind: "strong", text: part.slice(1, -1) }
          : { kind: "text", text: part },
    );
}
