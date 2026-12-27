// @ts-check
/**
 * Acerta os nomes de item que o jogo mudou e os dados do EE2 ainda não. Com o nome velho, o
 * Ctrl+D diz "Item desconhecido". A fonte são os arquivos do jogo publicados pelo RePoE.
 *
 *   node src/ext/dev/game-data/fix-item-names.mjs --cache <pasta>            corrige
 *   node src/ext/dev/game-data/fix-item-names.mjs --cache <pasta> --check    só lista
 *
 * `--cache` guarda os arquivos baixados: a cada patch, use uma pasta vazia.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DATA = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/data",
);
const SOURCE = "https://repoe-fork.github.io/poe2";
/** Pasta do EE2 → pasta do RePoE. */
const LANGUAGES = {
  "pt": "Portuguese",
  "de": "German",
  "es": "Spanish",
  "fr": "French",
  "ru": "Russian",
  "ko": "Korean",
  "ja": "Japanese",
  "cmn-Hant": "Traditional%20Chinese",
  "th": "Thai",
};

const at = process.argv.indexOf("--cache");
const cache = at > 0 ? process.argv[at + 1] : undefined;
if (!cache) throw new Error("falta --cache <pasta>");
const check = process.argv.includes("--check");
fs.mkdirSync(cache, { recursive: true });

/** @typedef {Record<string, { name?: string }>} Bases */
/** @returns {Promise<Bases>} */
async function bases(/** @type {string} */ folder) {
  const file = path.join(String(cache), `bases.${folder || "English"}.json`);
  if (!fs.existsSync(file)) {
    const url = `${SOURCE}/${folder ? `${folder}/` : ""}base_items.min.json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    fs.writeFileSync(file, await response.text());
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const english = await bases("");
for (const [lang, folder] of Object.entries(LANGUAGES)) {
  const local = await bases(folder);
  /** @type {Map<string, Set<string>>} */
  const names = new Map();
  for (const [id, { name }] of Object.entries(english)) {
    const now = local[id]?.name;
    if (!name || !now) continue;
    names.set(name, (names.get(name) ?? new Set()).add(now));
  }

  const file = path.join(DATA, lang, "items.ndjson");
  /** @type {Set<string>} */
  const changed = new Set();
  const lines = fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((line) => {
      if (!line) return line;
      const { namespace, refName, name } = JSON.parse(line);
      const now = namespace === "ITEM" ? names.get(refName) : undefined;
      // Um nome em inglês com dois na tradução: não dá para saber qual é o desta linha.
      if (now?.size !== 1 || now.has(name)) return line;
      const [right] = now;
      changed.add(`${name} → ${right}`);
      return line.replace(JSON.stringify(name), () => JSON.stringify(right));
    });
  if (changed.size && !check) fs.writeFileSync(file, lines.join("\n"));
  console.log(`${lang}: ${changed.size}`);
  if (lang === "pt") for (const line of changed) console.log(`  ${line}`);
}
