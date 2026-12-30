import type { Result } from "neverthrow";
import {
  asObject,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { strings } from "../shared/localized-json";

export interface PassiveNote {
  /** Caminho da figura (ui/passive-icon.ts). */
  icon: string;
  /** O que ela faz, uma frase por linha. */
  en: string[];
  pt: string[];
}

/** Lê `public/ext-data/reference/passive-notes.json` (dev/game-data/build-passive-notes.mjs). */
export function parsePassiveNotes(
  json: string,
): Result<ReadonlyMap<string, PassiveNote>, JsonReadError> {
  return readJson(
    json,
    (raw) =>
      new Map(
        Object.entries(asObject(raw, "$")).map(([id, value]) => {
          const path = `$.${id}`;
          const object = asObject(value, path);
          return [
            id,
            {
              icon: requiredString(object, "icon", path),
              en: strings(object, "en", path),
              pt: strings(object, "pt", path),
            },
          ];
        }),
      ),
  );
}
