import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ee2Pt } from "./ee2-pt";
import { pt } from "./pt";

/** "Rola" é gíria vulgar no Brasil: mods saem, orbes são tentativas, listas descem. */
const BAD = /\brol(?:a|e[mi]|o[us]?)(?!e)[a-zçãõáéíóú]*\b/i;

type Texts = { [key: string]: string | Texts };

function texts(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  return Object.values(value as Texts).flatMap(texts);
}

describe("textos em português", () => {
  it("não usam rolar nem rolagem", () => {
    const host = JSON.parse(
      readFileSync("public/data/pt/app_i18n.json", "utf8"),
    ) as Texts;
    // O que o addon corrige por cima do EE2 não aparece mais na tela.
    const merge = (base: Texts, over: Texts): Texts => {
      const out = { ...base };

      for (const [key, value] of Object.entries(over)) {
        const old = out[key];
        out[key] =
          typeof value === "object" && typeof old === "object"
            ? merge(old, value)
            : value;
      }

      return out;
    };
    const shown = [...texts(pt), ...texts(merge(host, ee2Pt as Texts))];
    expect(shown.filter((text) => BAD.test(text))).toEqual([]);
  });

  it("nem nos dados traduzidos", () => {
    const folder = "public/ext-data/crafting";
    const files = readdirSync(folder).filter((text) =>
      text.endsWith(".pt.json"),
    );
    const shown = files.flatMap((file) =>
      Object.values(
        JSON.parse(readFileSync(join(folder, file), "utf8")) as Record<
          string,
          { pt?: string }
        >,
      ).flatMap((entry) => entry.pt ?? []),
    );
    expect(shown.filter((text) => BAD.test(text))).toEqual([]);
  });
});
