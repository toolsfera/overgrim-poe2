import { err, ok } from "neverthrow";
import { describe, expect, it, vi } from "vitest";
import type { TranslationCache } from "../storage/translation-cache";
import { localStorageTranslationCache } from "../storage/translation-cache";
import { translateTexts } from "./translate-texts";

function memoryCache(): TranslationCache & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    get: (key) => map.get(key),
    set: (list) => list.forEach(([key, value]) => map.set(key, value)),
  };
}

/** IA falsa: devolve cada texto pedido em maiúsculas. */
const upperAi = vi.fn(async (prompt: string) => {
  const texts = JSON.parse(
    prompt.slice(prompt.lastIndexOf("\n") + 1),
  ) as string[];
  return ok(JSON.stringify(texts.map((t) => t.toUpperCase())));
});

describe("translateTexts", () => {
  it("pede só o que falta, uma vez por texto, e preserva a ordem", async () => {
    upperAi.mockClear();
    const cache = memoryCache();
    await translateTexts(["a"], "pt", { runAi: upperAi, cache });

    const result = await translateTexts(["b", "a", "b"], "pt", {
      runAi: upperAi,
      cache,
    });
    expect(result._unsafeUnwrap()).toEqual(["B", "A", "B"]);
    expect(upperAi).toHaveBeenCalledTimes(2);
    expect(upperAi.mock.calls[1][0]).toContain('["b"]');
  });

  it("não chama a IA quando tudo está no cache", async () => {
    upperAi.mockClear();
    const cache = memoryCache();
    await translateTexts(["x"], "pt", { runAi: upperAi, cache });
    await translateTexts(["x"], "pt", { runAi: upperAi, cache });
    expect(upperAi).toHaveBeenCalledTimes(1);
  });

  it("propaga erro da IA e não guarda nada", async () => {
    const cache = memoryCache();
    const result = await translateTexts(["x"], "pt", {
      runAi: async () => err({ kind: "disabled" }),
      cache,
    });
    expect(result._unsafeUnwrapErr()).toEqual({
      kind: "ai",
      error: { kind: "disabled" },
    });
    expect(cache.map.size).toBe(0);
  });

  it("resposta fora do formato vira bad-answer", async () => {
    const result = await translateTexts(["x", "y"], "pt", {
      runAi: async () => ok('["só uma"]'),
      cache: memoryCache(),
    });
    expect(result._unsafeUnwrapErr().kind).toBe("bad-answer");
  });
});

describe("localStorageTranslationCache", () => {
  function fakeStorage(): Storage {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, text: string) => {
        data.set(key, text);
      },
    } as Storage;
  }

  it("persiste entre instâncias e tolera conteúdo corrompido", () => {
    const storage = fakeStorage();
    localStorageTranslationCache(storage).set([["k", "v"]]);
    expect(localStorageTranslationCache(storage).get("k")).toBe("v");

    storage.setItem("overgrim:translations", "{lixo");
    expect(localStorageTranslationCache(storage).get("k")).toBeUndefined();
  });
});
