import { err, ok, type Result } from "neverthrow";

/**
 * Leitura validada de JSON vindo de fora (arquivos do usuário, sites de guias).
 * Cada leitor recebe o caminho do campo (`$.mods[2].severity`) para que o erro
 * aponte exatamente o que está errado.
 */
export type JsonReadError =
  | { kind: "invalid-json"; message: string }
  | { kind: "invalid-field"; path: string; expected: string };

export type JsonObject = Record<string, unknown>;

/** Erro interno de leitura; `readJson` o converte em `JsonReadError`. */
export class FieldError extends Error {
  constructor(
    readonly path: string,
    readonly expected: string,
  ) {
    super(`${path}: expected ${expected}`);
  }
}

/** Faz o parse e aplica `read`, convertendo falhas em `JsonReadError`. */
export function readJson<T>(
  json: string,
  read: (raw: unknown) => T,
): Result<T, JsonReadError> {
  let raw: unknown;

  try {
    raw = JSON.parse(json);
  } catch (error) {
    return err({ kind: "invalid-json", message: (error as Error).message });
  }

  try {
    return ok(read(raw));
  } catch (error) {
    if (error instanceof FieldError) {
      return err({
        kind: "invalid-field",
        path: error.path,
        expected: error.expected,
      });
    }

    throw error;
  }
}

export function asObject(value: unknown, path: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new FieldError(path, "object");
  }

  return value as JsonObject;
}

export function requiredString(
  obj: JsonObject,
  key: string,
  path: string,
): string {
  const value = obj[key];

  if (typeof value !== "string") {
    throw new FieldError(`${path}.${key}`, "string");
  }

  return value;
}

export function optionalString(
  obj: JsonObject,
  key: string,
  path: string,
): string | undefined {
  if (obj[key] === undefined || obj[key] === null) {
    return undefined;
  }

  return requiredString(obj, key, path);
}

export function requiredNumber(
  obj: JsonObject,
  key: string,
  path: string,
): number {
  const value = obj[key];

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new FieldError(`${path}.${key}`, "number");
  }

  return value;
}

export function optionalNumber(
  obj: JsonObject,
  key: string,
  path: string,
): number | undefined {
  if (obj[key] === undefined || obj[key] === null) {
    return undefined;
  }

  return requiredNumber(obj, key, path);
}

export function optionalArray(
  obj: JsonObject,
  key: string,
  path: string,
): unknown[] {
  const value = obj[key];

  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new FieldError(`${path}.${key}`, "array");
  }

  return value;
}

export function requiredOneOf<T extends string>(
  obj: JsonObject,
  key: string,
  path: string,
  allowed: readonly T[],
): T {
  const value = obj[key];

  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new FieldError(`${path}.${key}`, allowed.join(" | "));
  }

  return value as T;
}

/** Objeto `{ chave: número }`; ausente vira `{}`. */
export function optionalNumberRecord(
  obj: JsonObject,
  key: string,
  path: string,
): Record<string, number> {
  if (obj[key] === undefined || obj[key] === null) {
    return {};
  }

  const record = asObject(obj[key], `${path}.${key}`);

  for (const entryKey of Object.keys(record)) {
    requiredNumber(record, entryKey, `${path}.${key}`);
  }

  return record as Record<string, number>;
}
