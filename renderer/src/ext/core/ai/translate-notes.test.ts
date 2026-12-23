import { describe, expect, it } from "vitest";
import {
  buildTranslationPrompt,
  parseTranslationOutput,
  translationCacheKey,
} from "./translate-notes";

describe("buildTranslationPrompt", () => {
  it("inclui o idioma, a contagem e as notas como JSON", () => {
    const prompt = buildTranslationPrompt(["a", 'b "c"'], "pt");
    expect(prompt).toContain("Brazilian Portuguese");
    expect(prompt).toContain("JSON array of 2 strings");
    expect(prompt.endsWith(JSON.stringify(["a", 'b "c"']))).toBe(true);
  });
});

describe("parseTranslationOutput", () => {
  it("aceita o array puro ou dentro de bloco de código", () => {
    expect(parseTranslationOutput('["x","y"]', 2)._unsafeUnwrap()).toEqual([
      "x",
      "y",
    ]);
    expect(
      parseTranslationOutput(
        'Claro:\n```json\n["x", "y"]\n```',
        2,
      )._unsafeUnwrap(),
    ).toEqual(["x", "y"]);
  });

  it("recusa contagem diferente, não-strings e lixo", () => {
    expect(parseTranslationOutput('["x"]', 2).isErr()).toBe(true);
    expect(parseTranslationOutput("[1, 2]", 2).isErr()).toBe(true);
    expect(parseTranslationOutput("sem array", 1).isErr()).toBe(true);
    expect(parseTranslationOutput("[x, y]", 2).isErr()).toBe(true);
  });
});

describe("translationCacheKey", () => {
  it("é estável e separa idioma e texto", () => {
    expect(translationCacheKey("abc", "pt")).toBe(
      translationCacheKey("abc", "pt"),
    );
    expect(translationCacheKey("abc", "pt")).not.toBe(
      translationCacheKey("abc", "en"),
    );
    expect(translationCacheKey("abc", "pt")).not.toBe(
      translationCacheKey("abd", "pt"),
    );
  });
});
