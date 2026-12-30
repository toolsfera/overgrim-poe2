import type { Result } from "neverthrow";
import type { LocalizedText } from "../waystone/types";
import {
  asObject,
  FieldError,
  optionalString,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { localizedField } from "./lore";

/** Um pedaço da história do primeiro jogo, na ordem em que aconteceu. */
export interface Poe1Chapter {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  details: LocalizedText;
  /** O que isso tem a ver com o PoE 2, sem estragar revelação dele. */
  link?: LocalizedText;
}

export interface Poe1Person {
  id: string;
  name: string;
  namePt?: string;
  role: LocalizedText;
  summary: LocalizedText;
  details: LocalizedText;
}

export interface Poe1Lore {
  intro: LocalizedText;
  /** O mínimo para entender o PoE 2. */
  essentials: LocalizedText[];
  chapters: Poe1Chapter[];
  people: Poe1Person[];
}

export function parsePoe1Lore(json: string): Result<Poe1Lore, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const items = (key: string) => {
      const list = root[key];

      if (!Array.isArray(list)) {
        throw new FieldError(`$.${key}`, "array");
      }

      return list as unknown[];
    };
    return {
      intro: localizedField(root, "intro", "$"),
      essentials: items("essentials").map((text, i) =>
        localizedField({ text }, "text", `$.essentials[${i}]`),
      ),
      chapters: items("chapters").map((item, i): Poe1Chapter => {
        const path = `$.chapters[${i}]`;
        const obj = asObject(item, path);
        return {
          id: requiredString(obj, "id", path),
          title: localizedField(obj, "title", path),
          summary: localizedField(obj, "summary", path),
          details: localizedField(obj, "details", path),
          ...(obj.link ? { link: localizedField(obj, "link", path) } : {}),
        };
      }),
      people: items("people").map((item, i): Poe1Person => {
        const path = `$.people[${i}]`;
        const obj = asObject(item, path);
        const namePt = optionalString(obj, "namePt", path);
        return {
          id: requiredString(obj, "id", path),
          name: requiredString(obj, "name", path),
          ...(namePt ? { namePt } : {}),
          role: localizedField(obj, "role", path),
          summary: localizedField(obj, "summary", path),
          details: localizedField(obj, "details", path),
        };
      }),
    };
  });
}
