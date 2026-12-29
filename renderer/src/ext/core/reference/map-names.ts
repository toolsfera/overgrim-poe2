import type { Result } from "neverthrow";
import type { LocalizedText } from "../waystone/types";
import {
  asObject,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { isAtlasZone } from "./map-session";

/** Id do mapa no log (minúsculas) -> nome (public/ext-data/reference/map-names.json). */
export type MapNames = ReadonlyMap<string, LocalizedText>;

export function parseMapNames(json: string): Result<MapNames, JsonReadError> {
  return readJson(
    json,
    (raw) =>
      new Map(
        Object.entries(asObject(raw, "$")).map(([id, value]) => {
          const path = `$.${id}`;
          const name = asObject(value, path);
          return [
            id,
            {
              en: requiredString(name, "en", path),
              pt: requiredString(name, "pt", path),
            },
          ];
        }),
      ),
  );
}

/** Mapa sem nome conhecido (liga nova): o id do log, legível. Nome digitado à mão fica como está. */
export function mapIdLabel(area: string): string {
  if (!isAtlasZone(area)) {
    return area;
  }

  const label = area.slice(3).replace(/_/g, " ").trim();
  return label ? label[0].toUpperCase() + label.slice(1) : area;
}
