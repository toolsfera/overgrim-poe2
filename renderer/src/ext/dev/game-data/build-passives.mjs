// @ts-check
/**
 * Os nós da árvore de passivas: o id de texto que os guias usam, o número que o PoB usa, o nome em
 * inglês e português e com quais nós cada um se liga. Do RePoE do PoE 2 (exportação dos arquivos
 * do jogo; dados © Grinding Gear Games). Rodar de novo a cada patch.
 *
 *   node src/ext/dev/game-data/build-passives.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/reference/passives.json",
);
const SITE = "https://repoe-fork.github.io/poe2";

/** @typedef {{ id: string, hash: number, name: string, is_notable: boolean, is_keystone: boolean, is_free: boolean, is_multiple_choice_option: boolean, is_ascendancy_starting_node: boolean }} Passive */
/** @typedef {{ passives: Record<string, Passive>, groups: { passives: { hash: number, connections: number[] }[] }[] }} Tree */

/** @returns {Promise<Tree>} */
async function tree(/** @type {string} */ lang) {
  const url = `${SITE}/${lang}passive_skill_trees/Default.min.json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return /** @type {Promise<Tree>} */ (response.json());
}

/** "[SinisterJewelSockets|Sinister] [Jewel] Socket" vira "Sinister Jewel Socket". */
const plain = (/** @type {string} */ text) =>
  text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1").trim();

const [en, pt] = await Promise.all([tree(""), tree("Portuguese/")]);

/** @type {Map<number, number[]>} */
const links = new Map();
for (const group of en.groups)
  for (const { hash, connections } of group.passives) {
    // Cada ligação uma vez só; quem lê põe nos dois lados.
    links.set(hash, connections);
  }

/** @type {[string, string][]} */
const names = [];
/** @type {Map<string, number>} */
const nameIndex = new Map();
/** @type {Record<string, unknown[]>} */
const nodes = {};
for (const [key, passive] of Object.entries(en.passives)) {
  if (!passive.id || !links.has(passive.hash)) continue;
  const name = plain(passive.name);
  const local = plain(pt.passives[key]?.name || passive.name);
  const pair = `${name}|${local}`;
  if (!nameIndex.has(pair)) nameIndex.set(pair, names.push([name, local]) - 1);
  nodes[passive.id] = [
    passive.hash,
    nameIndex.get(pair),
    // 1 = notável ou pedra angular; 2 = não custa ponto (início da ascendência, opção de escolha).
    (passive.is_notable || passive.is_keystone ? 1 : 0) +
      (passive.is_free ||
      passive.is_multiple_choice_option ||
      passive.is_ascendancy_starting_node
        ? 2
        : 0),
    ...(links.get(passive.hash) ?? []),
  ];
}
fs.writeFileSync(OUT, `${JSON.stringify({ names, nodes })}\n`);
console.log(
  `${Object.keys(nodes).length} nós, ${names.length} nomes, ${Math.round(fs.statSync(OUT).size / 1024)} KB`,
);
