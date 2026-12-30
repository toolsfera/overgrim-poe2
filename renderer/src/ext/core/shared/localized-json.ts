import { localizedField } from "../lore/lore";
import type { LocalizedText } from "../waystone/types";
import {
  asObject,
  FieldError,
  optionalArray,
  type JsonObject,
} from "./json-reader";

/** Leitura dos arquivos escritos à mão, com texto em inglês e português. */
type Read<T> = (obj: JsonObject, path: string) => T;

export function list<T>(
  obj: JsonObject,
  key: string,
  path: string,
  read: Read<T>,
) {
  return optionalArray(obj, key, path).map((raw, i) => {
    const text = `${path}.${key}[${i}]`;
    return read(asObject(raw, text), text);
  });
}
export const strings = (obj: JsonObject, key: string, path: string) =>
  optionalArray(obj, key, path).map((value, i) => {
    if (typeof value !== "string") {
      throw new FieldError(`${path}.${key}[${i}]`, "string");
    }

    return value;
  });
/** Aqui os dois idiomas são obrigatórios: a tela mostra um e, nos nomes, os dois. */
export function both(
  obj: JsonObject,
  key: string,
  path: string,
): LocalizedText {
  const text = localizedField(obj, key, path);

  if (!text.pt) {
    throw new FieldError(`${path}.${key}.pt`, "string");
  }

  return text;
}
export const texts = (obj: JsonObject, key: string, path: string) =>
  list(obj, key, path, (raw, path) => both({ text: raw }, "text", path));
export const maybe = (obj: JsonObject, key: string, path: string) =>
  obj[key] ? both(obj, key, path) : undefined;
