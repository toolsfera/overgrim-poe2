// @ts-check
/**
 * Nomes dos mapas do Atlas em inglês e português, pelo id que o log do jogo escreve
 * (RePoE do PoE 2; dados © Grinding Gear Games).
 *
 *   node src/ext/dev/game-data/build-map-names.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/reference/map-names.json",
);

/** @returns {Promise<Record<string, { name?: string }>>} */
async function load(/** @type {string} */ folder) {
  const url = `https://repoe-fork.github.io/poe2/${folder}world_areas.min.json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return /** @type {Promise<Record<string, any>>} */ (response.json());
}
const [en, pt] = await Promise.all([load(""), load("Portuguese/")]);

const names = Object.fromEntries(
  Object.entries(en)
    .filter(([id, area]) => /^map/i.test(id) && area.name?.trim())
    .map(([id, area]) => [
      id.toLowerCase(),
      { en: area.name, pt: pt[id]?.name || area.name },
    ])
    .sort(([a], [b]) => String(a).localeCompare(String(b))),
);
fs.writeFileSync(OUT, `${JSON.stringify(names, null, 1)}\n`);
console.log(`${Object.keys(names).length} mapas`);
