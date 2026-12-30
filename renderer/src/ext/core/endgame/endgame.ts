import type { Result } from "neverthrow";
import {
  asObject,
  optionalNumber,
  optionalString,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { both, list, maybe, strings, texts } from "../shared/localized-json";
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
  more: {
    title: LocalizedText;
    points: LocalizedText[];
    art?: string;
    item?: string;
  }[];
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

export function parseEndgame(json: string): Result<EndgameData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    return {
      patch: requiredString(root, "patch", "$"),
      reviewedAt: requiredString(root, "reviewedAt", "$"),
      objectives: list(root, "objectives", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        group: requiredOneOf(object, "group", path, OBJECTIVE_GROUPS),
        name: both(object, "name", path),
        do: both(object, "do", path),
        art: requiredString(object, "art", path),
        gives: maybe(object, "gives", path),
        items: strings(object, "items", path),
        seen: strings(object, "seen", path),
        boss: optionalString(object, "boss", path),
        mechanic: optionalString(object, "mechanic", path),
      })),
      bosses: list(root, "bosses", "$", (right, path) => ({
        id: requiredString(right, "id", path),
        name: both(right, "name", path),
        arena: both(right, "arena", path),
        areas: strings(right, "areas", path),
        level: optionalNumber(right, "level", path),
        steps: texts(right, "steps", path),
        keys: list(right, "keys", path, (object, kAt) => ({
          item: requiredString(object, "item", kAt),
          count: requiredNumber(object, "count", kAt),
        })),
        repeat: both(right, "repeat", path),
        uniques: strings(right, "uniques", path),
        mechanic: optionalString(right, "mechanic", path),
        atlas: maybe(right, "atlas", path),
        note: maybe(right, "note", path),
      })),
      trials: list(root, "trials", "$", (t, path) => ({
        points: requiredNumber(t, "points", path),
        ways: list(t, "ways", path, (way, wAt) => ({
          trial: both(way, "trial", wAt),
          key: requiredString(way, "key", wAt),
          how: both(way, "how", wAt),
        })),
      })),
      tips: list(root, "tips", "$", (t, path) => ({
        id: requiredString(t, "id", path),
        name: both(t, "name", path),
        points: texts(t, "points", path),
        art: optionalString(t, "art", path),
        item: optionalString(t, "item", path),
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
      mechanics: list(root, "mechanics", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        kind: requiredOneOf(object, "kind", path, MECHANIC_KINDS),
        name: both(object, "name", path),
        what: both(object, "what", path),
        steps: texts(object, "steps", path),
        care: texts(object, "care", path),
        rewards: list(object, "rewards", path, (detail, detailPath) => ({
          note: both(detail, "note", detailPath),
          items: strings(detail, "items", detailPath),
        })),
        passives: list(object, "passives", path, (detail, detailPath) => ({
          name: both(detail, "name", detailPath),
          effect: both(detail, "effect", detailPath),
        })),
        more: list(object, "more", path, (detail, detailPath) => ({
          title: both(detail, "title", detailPath),
          points: texts(detail, "points", detailPath),
          art: optionalString(detail, "art", detailPath),
          item: optionalString(detail, "item", detailPath),
        })),
        tablet: optionalString(object, "tablet", path),
        boss: optionalString(object, "boss", path),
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
