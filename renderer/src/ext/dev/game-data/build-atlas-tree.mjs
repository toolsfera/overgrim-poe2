// @ts-check
/**
 * A árvore principal do Atlas: lugar de cada nó, ligações, nomes e textos em inglês e português, com as
 * opções dos nós de escolha. Do RePoE do PoE 2 (dados © Grinding Gear Games). Rodar a cada patch.
 *
 *   node src/ext/dev/game-data/build-atlas-tree.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { iconPath, LANGS, plain, repoe } from "./repoe-passives.mjs";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/endgame/atlas-tree.json",
);
const START = "AtlasGenericStart";

const [en, pt] = await Promise.all(
  Object.values(LANGS).map((dir) => repoe(dir, "passive_skill_trees/Atlas")),
);

/** @type {Map<number, { x: number, y: number, links: number[] }>} */
const places = new Map();
for (const group of en.groups)
  for (const spot of group.passives) {
    const radius = en.orbit_radii[spot.radius];
    const angle =
      (2 * Math.PI * spot.position_clockwise) /
      en.skills_per_orbit[spot.radius];
    places.set(spot.hash, {
      x: Math.round(group.x + radius * Math.sin(angle)),
      y: Math.round(group.y - radius * Math.cos(angle)),
      links: spot.connections,
    });
  }

/** @type {Map<number, Set<number>>} */
const near = new Map();
for (const [hash, { links }] of places)
  for (const other of links)
    for (const [a, b] of [
      [hash, other],
      [other, hash],
    ])
      near.set(a, (near.get(a) ?? new Set()).add(b));

const text = (
  /** @type {string} */ key,
  /** @type {(node: any) => unknown} */ read,
) => ({
  en: read(en.passives[key]),
  pt: read(pt.passives[key] ?? en.passives[key]),
});
const words = (/** @type {string} */ key) => ({
  name: text(key, (node) => plain(node.name)),
  text: text(key, (node) =>
    (node.stat_text ?? []).flatMap((/** @type {string} */ line) =>
      plain(line).split("\n"),
    ),
  ),
});

const start = Number(
  Object.keys(en.passives).find((key) => en.passives[key].id === START),
);
const seen = new Set([start]);
const queue = [start];
for (let hash = queue.pop(); hash !== undefined; hash = queue.pop())
  for (const other of near.get(hash) ?? [])
    if (!seen.has(other)) {
      seen.add(other);
      queue.push(other);
    }

const nodes = [...seen].map((hash) => {
  const node = en.passives[hash];
  return {
    id: hash,
    ...words(String(hash)),
    icon: iconPath(node.icon ?? ""),
    x: places.get(hash)?.x,
    y: places.get(hash)?.y,
    links: (places.get(hash)?.links ?? []).filter((other) => seen.has(other)),
    ...(node.variants?.length && {
      options: node.variants.map((/** @type {number} */ v) => words(String(v))),
    }),
  };
});
fs.writeFileSync(OUT, `${JSON.stringify({ start, nodes })}\n`);
console.log(
  `${nodes.length} nós, ${Math.round(fs.statSync(OUT).size / 1024)} KB`,
);
