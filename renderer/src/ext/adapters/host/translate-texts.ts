import { err, ok, type Result } from "neverthrow";
import {
  buildTranslationPrompt,
  parseTranslationOutput,
  translationCacheKey,
  type UiLang,
} from "../../core/ai/translate-notes";
import type { TranslationCache } from "../storage/translation-cache";
import type { AiClientError } from "./ai-client";

export type TranslateError =
  { kind: "ai"; error: AiClientError } | { kind: "bad-answer"; detail: string };

export interface TranslateDeps {
  runAi: (prompt: string) => Promise<Result<string, AiClientError>>;
  cache: TranslationCache;
}

/**
 * Traduz textos usando o cache primeiro: só os que faltam vão para a IA, numa chamada.
 * Devolve na mesma ordem. Textos repetidos são pedidos uma vez.
 */
export async function translateTexts(
  texts: string[],
  lang: UiLang,
  deps: TranslateDeps,
): Promise<Result<string[], TranslateError>> {
  const keys = texts.map((t) => translationCacheKey(t, lang));
  const missing = [
    ...new Map(
      texts
        .map((text, i) => [keys[i], text] as const)
        .filter(([key]) => deps.cache.get(key) === undefined),
    ),
  ];

  if (missing.length) {
    const answer = await deps.runAi(
      buildTranslationPrompt(
        missing.map(([, text]) => text),
        lang,
      ),
    );

    if (answer.isErr()) {
      return err({ kind: "ai", error: answer.error });
    }

    const parsed = parseTranslationOutput(answer.value, missing.length);

    if (parsed.isErr()) {
      return err({ kind: "bad-answer", detail: parsed.error });
    }

    deps.cache.set(missing.map(([key], i) => [key, parsed.value[i]]));
  }

  return ok(keys.map((key, i) => deps.cache.get(key) ?? texts[i]));
}
