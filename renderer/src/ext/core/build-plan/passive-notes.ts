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
          const at = `$.${id}`;
          const o = asObject(value, at);
          return [
            id,
            {
              icon: requiredString(o, "icon", at),
              en: strings(o, "en", at),
              pt: strings(o, "pt", at),
            },
          ];
        }),
      ),
  );
}
