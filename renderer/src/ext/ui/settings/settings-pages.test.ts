import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ee2Pt } from "../i18n/ee2-pt";
import { en } from "../i18n/en";
import { pt } from "../i18n/pt";
import { SETTINGS_PAGES } from "./settings-pages";

const base = (lang: string) =>
  JSON.parse(readFileSync(`public/data/${lang}/app_i18n.json`, "utf8"));
/** Como no app: por cima do texto do EE2 vêm as correções e os textos do addon. */
const TEXTS = {
  en: [{ ext: en }, base("en")],
  pt: [{ ext: pt }, ee2Pt, base("pt")],
};
const textOf = (layers: object[], key: string) =>
  layers.map((texts) => find(texts, key)).find((text) => text !== undefined);
const find = (texts: object, key: string) =>
  key
    .split(".")
    .reduce<unknown>(
      (result, part) => (result as Record<string, unknown> | undefined)?.[part],
      texts,
    );

it.each(["en", "pt"] as const)(
  "toda página tem título, frase e opções que a busca acha (%s)",
  (lang) => {
    const keys = Object.entries(SETTINGS_PAGES).flatMap(([title, page]) => [
      title,
      `ext.settings.pages.${page.id}`,
      ...page.finds,
    ]);
    const missing = keys.filter(
      (key) => typeof textOf(TEXTS[lang], key) !== "string",
    );
    expect(missing).toEqual([]);
  },
);
