// @ts-check
/**
 * Acerta o que o jogo renomeou e os dados do EE2 ainda não: o nome do item em cada idioma (com o
 * velho, o Ctrl+D diz "Item desconhecido") e o código dele no trade (com o velho, a busca de preço
 * falha). As fontes são os arquivos do jogo publicados pelo RePoE e a lista do próprio site.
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
const TRADE = "https://www.pathofexile.com/api/trade2/data/static";
/** Pasta do EE2 → pasta do RePoE. */
const LANGUAGES = {
  "en": "",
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

/** Nome em inglês → código, dos itens que o site troca por quantidade. */
async function tradeCodes() {
  const file = path.join(String(cache), "trade-static.json");
  if (!fs.existsSync(file)) {
    const response = await fetch(TRADE, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!response.ok) throw new Error(`${TRADE}: HTTP ${response.status}`);
    fs.writeFileSync(file, await response.text());
  }
  /** @type {{ result: { entries: { id: string, text?: string }[] }[] }} */
  const { result } = JSON.parse(fs.readFileSync(file, "utf8"));
  const entries = result.flatMap((group) => group.entries);
  return {
    known: new Set(entries.map(({ id }) => id)),
    byName: new Map(entries.map(({ id, text }) => [text, id])),
  };
}

const english = await bases("");
const codes = await tradeCodes();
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
      const { namespace, refName, name, tradeTag } = JSON.parse(line);
      const code = codes.byName.get(refName);
      if (tradeTag && code && !codes.known.has(tradeTag)) {
        changed.add(`${tradeTag} → ${code}`);
        line = line.replace(
          `"tradeTag": ${JSON.stringify(tradeTag)}`,
          `"tradeTag": ${JSON.stringify(code)}`,
        );
      }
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
