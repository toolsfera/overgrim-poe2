// @ts-check
/**
 * Notáveis e ascendências que combinam com cada tipo, da árvore do PoB. Não é uma árvore pronta: são os
 * notáveis cujo texto fala do tipo, do mais perto ao mais longe do começo de cada classe.
 */
import fs from "node:fs";
import path from "node:path";

/** Quantos notáveis por classe, e até quantos pontos do começo. */
const COUNT = 6;
const MAX_POINTS = 22;

/** @type {any} */
let tree;
/** @type {Map<number, number[]>} */
const links = new Map();
function load(/** @type {string} */ pob) {
  if (tree) return;
  tree = JSON.parse(
    fs.readFileSync(path.join(pob, "TreeData/1_0/tree.json"), "utf8"),
  );
  for (const node of Object.values(tree.nodes))
    for (const { id } of node.connections ?? []) {
      links.set(node.skill, [...(links.get(node.skill) ?? []), id]);
      links.set(id, [...(links.get(id) ?? []), node.skill]);
    }
}
const nodeOf = (/** @type {number} */ id) => tree.nodes[String(id)];

/** Pontos gastos do começo da classe até cada nó. */
function distances(/** @type {number} */ start) {
  const at = new Map([[start, 0]]);
  const queue = [start];
  for (const id of queue)
    for (const next of links.get(id) ?? []) {
      const node = nodeOf(next);
      if (!node || at.has(next) || node.ascendancyName || node.classesStart)
        continue;
      at.set(next, /** @type {number} */ (at.get(id)) + 1);
      queue.push(next);
    }
  return at;
}

export function passivesFor(
  /** @type {{ id: string, passives: { want: RegExp, not?: RegExp }, ascendancies: [string, string][] }} */ kind,
  /** @type {string} */ pob,
  /** @type {Record<string, unknown>} Nós que o app conhece (reference/passives.json). */ known,
) {
  load(pob);
  const nodes = /** @type {any[]} */ (Object.values(tree.nodes));
  const { want, not } = kind.passives;
  /** @type {Record<string, unknown[]>} */
  const passives = {};
  for (const { name: className } of tree.classes) {
    const start = nodes.find((n) => n.classesStart?.includes(className));
    if (!start) throw new Error(`sem começo na árvore: ${className}`);
    const at = distances(start.skill);
    passives[className] = nodes
      .filter((n) => {
        const text = (n.stats ?? []).join("\n");
        const points = at.get(n.skill);
        return (
          n.isNotable &&
          !n.ascendancyName &&
          known[n.stringId] &&
          // Só aparece para quem tem uma ascendência certa (a da Oracle).
          !n.unlockConstraint &&
          !n.stringId.startsWith("oracle_") &&
          points !== undefined &&
          points <= MAX_POINTS &&
          want.test(text) &&
          !not?.test(text)
        );
      })
      .map((n) => ({
        id: n.stringId,
        points: at.get(n.skill),
        stats: n.stats,
      }))
      .sort((a, b) => a.points - b.points || (a.id < b.id ? -1 : 1))
      .slice(0, COUNT);
  }
  const ascendancies = kind.ascendancies.map(([name, notable]) => {
    const owner = tree.classes.find((/** @type {any} */ c) =>
      c.ascendancies.some((/** @type {any} */ a) => a.name === name),
    );
    const node = nodes.find(
      (n) => n.ascendancyName === name && n.name === notable,
    );
    if (!owner || !node || !known[node.stringId])
      throw new Error(`ascendência ou notável: ${name}, ${notable}`);
    return {
      name,
      className: owner.name,
      notable: { id: node.stringId, stats: node.stats },
    };
  });
  return { ascendancies, passives };
}
