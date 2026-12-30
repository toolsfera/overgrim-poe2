import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/** Bloco do vendedor: um stat pela referência em inglês do EE2 e o mínimo sugerido. */
export interface VendorBlock {
  id: string;
  ref: string;
  min: number;
}

/** Propriedade da pedra-guia pela chave do rótulo em CLIENT_STRINGS do EE2. */
export interface WaystonePropertyBlock {
  id: string;
  label: string;
  min: number;
}

export interface SearchBlocks {
  maxLength: number;
  waystone: {
    /** Nome da base com "#" no nível, em inglês: "Waystone (Tier #)". */
    baseName: string;
    properties: WaystonePropertyBlock[];
    /** Outros rótulos que podem estar na pedra-guia, para os trechos não casarem com eles. */
    otherLabels: string[];
  };
  vendor: VendorBlock[];
}

export function parseSearchBlocks(
  json: string,
): Result<SearchBlocks, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const way = asObject(root.waystone, "$.waystone");
    const list = (value: unknown, path: string): unknown[] => {
      if (!Array.isArray(value)) {
        throw new FieldError(path, "array");
      }

      return value;
    };
    return {
      maxLength: requiredNumber(root, "maxLength", "$"),
      waystone: {
        baseName: requiredString(way, "baseName", "$.waystone"),
        properties: list(way.properties, "$.waystone.properties").map(
          (part, i) => {
            const path = `$.waystone.properties[${i}]`;
            const object = asObject(part, path);
            return {
              id: requiredString(object, "id", path),
              label: requiredString(object, "label", path),
              min: requiredNumber(object, "min", path),
            };
          },
        ),
        otherLabels: list(way.otherLabels, "$.waystone.otherLabels").map(
          (line, i) => {
            if (typeof line !== "string") {
              throw new FieldError(`$.waystone.otherLabels[${i}]`, "string");
            }

            return line;
          },
        ),
      },
      vendor: list(root.vendor, "$.vendor").map((value, i) => {
        const path = `$.vendor[${i}]`;
        const object = asObject(value, path);
        return {
          id: requiredString(object, "id", path),
          ref: requiredString(object, "ref", path),
          min: requiredNumber(object, "min", path),
        };
      }),
    };
  });
}
