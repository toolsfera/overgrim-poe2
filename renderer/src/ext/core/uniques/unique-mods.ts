import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalString,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/** Uma linha de mod do único; `variant` quando só vale numa das escolhas do item. */
export interface UniqueModLine {
  text: string;
  variant: string | null;
}

/** Mods da versão atual de um único (public/ext-data/reference/unique-mods.json). */
export interface UniqueMods {
  name: string;
  base: string;
  implicits: UniqueModLine[];
  mods: UniqueModLine[];
  /** Onde cai, quando o único tem origem fixa (em inglês). */
  source: string | null;
  league: string | null;
}

function lines(raw: unknown[], path: string): UniqueModLine[] {
  return raw.map((line, i) => {
    const text = `${path}[${i}]`;
    const obj = asObject(line, text);
    return {
      text: requiredString(obj, "text", text),
      variant: optionalString(obj, "variant", text) ?? null,
    };
  });
}

export function parseUniqueMods(
  json: string,
): Result<Map<string, UniqueMods>, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.uniques)) {
      throw new FieldError("$.uniques", "array");
    }

    const out = new Map<string, UniqueMods>();
    root.uniques.forEach((unique, i) => {
      const path = `$.uniques[${i}]`;
      const obj = asObject(unique, path);
      const item: UniqueMods = {
        name: requiredString(obj, "name", path),
        base: requiredString(obj, "base", path),
        implicits: lines(
          optionalArray(obj, "implicits", path),
          `${path}.implicits`,
        ),
        mods: lines(optionalArray(obj, "mods", path), `${path}.mods`),
        source: optionalString(obj, "source", path) ?? null,
        league: optionalString(obj, "league", path) ?? null,
      };
      out.set(item.name, item);
    });
    return out;
  });
}
