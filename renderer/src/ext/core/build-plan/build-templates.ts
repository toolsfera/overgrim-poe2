import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { parseStatPriority, type StatPriority } from "./stat-priority";

/**
 * Tipos comuns de build (lacaios, raio, arco…) para quem ainda não carregou a sua. Só dizem
 * quais mods costumam servir: não há personagem, então nada de comparar peças nem medir dano.
 */
export interface BuildTemplate {
  id: string;
  name: { pt: string; en: string };
  /** Mods por tipo de peça (`categorySlot`), do mais importante para o menos. */
  slots: Record<string, StatPriority[]>;
}

export function parseBuildTemplates(
  json: string,
): Result<BuildTemplate[], JsonReadError> {
  return readJson(json, (raw) =>
    optionalArray(asObject(raw, "$"), "templates", "$").map((entry, i) => {
      const path = `$.templates[${i}]`;
      const template = asObject(entry, path);
      const name = asObject(template.name, `${path}.name`);
      const slots = asObject(template.slots, `${path}.slots`);
      return {
        id: requiredString(template, "id", path),
        name: {
          pt: requiredString(name, "pt", `${path}.name`),
          en: requiredString(name, "en", `${path}.name`),
        },
        slots: Object.fromEntries(
          Object.keys(slots).map((slot) => [
            slot,
            optionalArray(slots, slot, `${path}.slots`).map((text, index) => {
              if (typeof text !== "string") {
                throw new FieldError(
                  `${path}.slots.${slot}[${index}]`,
                  "string",
                );
              }

              return parseStatPriority(index + 1, text);
            }),
          ]),
        ),
      };
    }),
  );
}
