// @ts-check
/**
 * Ícones que faltam nos dados do EE2 (`%NOT_FOUND%`): ele só conhece os que já viu num
 * anúncio. O RePoE diz a arte de cada item; quando outra base usa a mesma arte, vale o
 * endereço oficial dela, e no resto a cópia que o RePoE publica. Nenhuma imagem vem para o
 * projeto: o arquivo gerado só guarda endereços.
 *
 *   node src/ext/dev/game-data/build-item-icons.mjs --repoe <pasta com data/> [--check]
 *
 * `--check` confere se cada endereço do RePoE responde e tira os que não existem.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { imageExists } from "./patch/images.mjs";

const RENDERER = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);
const OUT = path.join(RENDERER, "public/ext-data/reference/item-icons.json");
const HOST = "https://repoe-fork.github.io/poe2/Art/";

const args = process.argv.slice(2);
const repoe = args[args.indexOf("--repoe") + 1];
if (!args.includes("--repoe") || !repoe)
  throw new Error("falta --repoe <pasta>");
const readData = (/** @type {string} */ name) =>
  JSON.parse(fs.readFileSync(path.join(repoe, "data", name), "utf8"));

/** `Art/2DItems/X.dds` → `2DItems/X`, como o CDN do jogo escreve. */
const artOf = (/** @type {any} */ entry) =>
  entry.visual_identity?.dds_file?.replace(/^Art\//, "").replace(/\.dds$/, "");

/** @returns {Map<string, string>} nome em inglês → arte */
function artByName(/** @type {any[]} */ entries) {
  const out = new Map();
  for (const entry of entries) {
    const art = artOf(entry);
    if (!entry.name || !art || entry.is_alternate_art) continue;
    // Nome repetido: fica o item que existe no jogo, não o de teste.
    if (!out.has(entry.name) || entry.release_state === "released")
      out.set(entry.name, art);
  }
  return out;
}
const bases = artByName(Object.values(readData("base_items.json")));
const uniques = artByName(Object.values(readData("uniques.json")));

/** A arte dentro de um endereço oficial (`/gen/image/<json em base64>/...`). */
function artOfUrl(/** @type {string} */ url) {
  const code = /\/gen\/image\/([^/]+)\//.exec(url)?.[1];
  if (!code) return undefined;
  return JSON.parse(Buffer.from(code, "base64").toString("utf8"))[2]?.f;
}

const rows = fs
  .readFileSync(path.join(RENDERER, "public/data/en/items.ndjson"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
/** @type {Map<string, string>} */
const official = new Map();
for (const { icon } of rows) {
  const art = icon?.startsWith("https://") && artOfUrl(icon);
  if (art && !official.has(art)) official.set(art, icon);
}

/** O que o arquivo já tinha: base que o jogo renomeou some do RePoE, mas o EE2 ainda usa o nome antigo. */
const previous = fs.existsSync(OUT)
  ? JSON.parse(fs.readFileSync(OUT, "utf8")).icons
  : {};

/** @type {Record<string, Record<string, string>>} */
const icons = { ITEM: {}, UNIQUE: {}, GEM: {} };
const missing = [];
const arts = new Set();
for (const { namespace, refName, icon } of rows) {
  if (icon?.startsWith("https://") || !icons[namespace]) continue;
  const art =
    (namespace === "UNIQUE" ? uniques : bases).get(refName) ??
    previous[namespace]?.[refName];
  if (!art) missing.push(`${namespace} ${refName}`);
  else if (art.startsWith("https://")) icons[namespace][refName] = art;
  else if (official.has(art))
    icons[namespace][refName] = official.get(art) ?? "";
  else {
    icons[namespace][refName] = art;
    arts.add(art);
  }
}

// Bases que o filtro de loot cita e o EE2 não conhece.
const known = new Set(rows.map((row) => row.refName));
const filter = fs.readFileSync(
  path.join(RENDERER, "public/ext-data/loot-filter/default.filter"),
  "utf8",
);
for (const [line] of filter.matchAll(/^#?\s*BaseType .*$/gm)) {
  for (const [, name] of line.matchAll(/"([^"]+)"/g)) {
    const art = bases.get(name);
    if (!art || known.has(name) || icons.ITEM[name]) continue;
    const url = official.get(art);
    icons.ITEM[name] = url ?? art;
    if (!url) arts.add(art);
  }
}

if (args.includes("--check")) {
  const queue = [...arts];
  const broken = new Set();
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let art = queue.pop(); art; art = queue.pop()) {
        if (!(await imageExists(`${HOST}${art}.webp`))) broken.add(art);
      }
    }),
  );
  for (const list of Object.values(icons))
    for (const [name, art] of Object.entries(list))
      if (broken.has(art)) {
        Reflect.deleteProperty(list, name);
        missing.push(`(sem imagem) ${name}`);
      }
}

const sorted = Object.fromEntries(
  Object.entries(icons).map(([ns, list]) => [
    ns,
    Object.fromEntries(
      Object.entries(list).sort(([a], [b]) => a.localeCompare(b, "en")),
    ),
  ]),
);
fs.writeFileSync(
  OUT,
  `${JSON.stringify({ source: "https://github.com/repoe-fork/poe2", host: HOST, icons: sorted }, null, 1)}\n`,
);
const total = Object.values(sorted).map((l) => Object.keys(l).length);
console.info(
  `ícones: ${total.join(" + ")} (itens, únicos, gemas), ${arts.size} artes do RePoE`,
);
console.info(`sem ícone: ${missing.length}`, missing.slice(0, 20).join(", "));
