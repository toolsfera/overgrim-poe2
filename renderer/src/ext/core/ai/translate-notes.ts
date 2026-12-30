import { err, ok, type Result } from "neverthrow";

/** Idiomas da interface do addon (SPEC: cliente do jogo em EN e PT-BR). */
export type UiLang = "en" | "pt";

const LANG_NAMES: Record<UiLang, string> = {
  en: "English",
  pt: "Brazilian Portuguese",
};

/**
 * Pedido de tradução em lote: uma chamada para várias notas, resposta em JSON.
 * As notas dos guias usam a marcação do jogo (`<rgb(r,g,b)>{texto}`, `<b>{...}`),
 * que precisa voltar intacta para o parser de marcação.
 */
export function buildTranslationPrompt(texts: string[], lang: UiLang): string {
  return [
    `Translate each string in the JSON array below to ${LANG_NAMES[lang]}.`,
    "They are notes from a Path of Exile 2 build guide.",
    lang === "pt"
      ? "Use the terms of the official Brazilian Portuguese game client where you know them."
      : "Use the terms of the official English game client.",
    "Keep markup such as <rgb(255,0,0)>{...}, <b>{...}, <i>{...} exactly as is, translating only the text inside the braces.",
    "Keep numbers, + and % signs as they are.",
    `Answer with only a JSON array of ${texts.length} strings, in the same order, and nothing else.`,
    "",
    JSON.stringify(texts),
  ].join("\n");
}

/**
 * Lê a resposta da IA. Aceita o array cercado por texto ou por bloco de código,
 * mas exige o mesmo número de strings pedido.
 */
export function parseTranslationOutput(
  output: string,
  expectedCount: number,
): Result<string[], string> {
  const start = output.indexOf("[");
  const end = output.lastIndexOf("]");

  if (start === -1 || end < start) {
    return err("no JSON array in the answer");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(output.slice(start, end + 1));
  } catch (error) {
    return err(`invalid JSON: ${(error as Error).message}`);
  }

  if (
    !Array.isArray(parsed) ||
    !parsed.every((text) => typeof text === "string")
  ) {
    return err("the answer is not an array of strings");
  }

  if (parsed.length !== expectedCount) {
    return err(`expected ${expectedCount} strings, got ${parsed.length}`);
  }

  return ok(parsed);
}

/** Chave estável de cache para um texto num idioma (FNV-1a de 32 bits + tamanho). */
export function translationCacheKey(text: string, lang: UiLang): string {
  let hash = 0x811c9dc5;

  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return `${lang}:${hash.toString(16).padStart(8, "0")}:${text.length}`;
}
