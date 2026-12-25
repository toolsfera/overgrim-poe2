// @ts-check
/**
 * Os nomes fixos que o código do app espera achar nos dados: tipos de base, encaixes de runa, classes de
 * essência. Nome novo, ou que sumiu, costuma ser a fonte mudando de formato: a tela perderia itens sem
 * dar erro. `vocabulary.json` guarda os que o app sabe ler, e só uma pessoa o muda (`patch.mjs vocabulary`).
 */
import fs from "node:fs";
import path from "node:path";
import { EXT_DATA, HERE, readJson } from "./files.mjs";

/** @typedef {Record<string, string[]>} Vocabulary */

const FILE = path.join(HERE, "vocabulary.json");

/** @type {Record<string, { file: string, read: (json: any) => (string | undefined)[] }>} */
const FIELDS = {
  "tipo de base": {
    file: "reference/bases.json",
    read: ({ bases }) => bases.map((/** @type {any} */ b) => b.type),
  },
  "subtipo de base": {
    file: "reference/bases.json",
    read: ({ bases }) => bases.map((/** @type {any} */ b) => b.subType),
  },
  "tipo de base nos mods": {
    file: "crafting/mod-tiers.json",
    read: ({ bases }) =>
      Object.values(bases).map((/** @type {any} */ b) => b.type),
  },
  "tipo de runa": {
    file: "crafting/augments.json",
    read: ({ augments }) => augments.map((/** @type {any} */ a) => a.type),
  },
  "encaixe de runa": {
    file: "crafting/augments.json",
    read: ({ augments }) =>
      augments.flatMap((/** @type {any} */ a) =>
        a.slots.map((/** @type {any} */ s) => s.slot),
      ),
  },
  "classe de essência": {
    file: "crafting/essences.json",
    read: ({ essences }) =>
      essences.flatMap((/** @type {any} */ e) =>
        e.effects.flatMap((/** @type {any} */ f) => f.classes),
      ),
  },
  "tipo de gema": {
    file: "reference/gems.json",
    read: ({ gems }) => gems.map((/** @type {any} */ g) => g.type),
  },
};

/** @returns {Vocabulary} */
export function currentVocabulary(root = EXT_DATA) {
  return Object.fromEntries(
    Object.entries(FIELDS).map(([field, { file, read }]) => [
      field,
      [
        ...new Set(
          read(readJson(path.join(root, file))).flatMap((v) => v ?? []),
        ),
      ].sort(),
    ]),
  );
}

/** @returns {Vocabulary} */
export const knownVocabulary = () => readJson(FILE);

export function saveVocabulary() {
  fs.writeFileSync(FILE, `${JSON.stringify(currentVocabulary(), null, 1)}\n`);
}

/** Uma frase por campo que saiu do combinado; lista vazia quando o app sabe ler tudo. */
export function formatBreaks(
  known = knownVocabulary(),
  now = currentVocabulary(),
) {
  return Object.entries(FIELDS).flatMap(([field, { file }]) => {
    const [before, after] = [known[field] ?? [], now[field] ?? []];
    const parts = [
      ["novo", after.filter((name) => !before.includes(name))],
      ["sumiu", before.filter((name) => !after.includes(name))],
    ].flatMap(([label, names]) =>
      names.length
        ? [`${label}: ${/** @type {string[]} */ (names).join(", ")}`]
        : [],
    );
    return parts.length
      ? [`**${field}** (\`${file}\`) ${parts.join("; ")}`]
      : [];
  });
}
