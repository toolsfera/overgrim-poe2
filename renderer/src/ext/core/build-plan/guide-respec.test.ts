import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { groupNodes, guideRespec, respecLevels } from "./guide-respec";
import { parsePassiveTree } from "./passive-tree";
import type { BuildPlan } from "./types";

const tree = parsePassiveTree(
  readFileSync(
    new URL(
      "../../../../public/ext-data/reference/passives.json",
      import.meta.url,
    ),
    "utf8",
  ),
)._unsafeUnwrap();

const passive = (nodeId: string, min: number, max: number) => ({
  nodeId,
  levels: { min, max },
});
/** O trecho do guia real de Lich em que Duração e Cronomancia dão lugar ao Exército Descartável. */
const plan: BuildPlan = {
  name: "Guia",
  gems: [],
  slots: [],
  passives: [
    passive("attributes83", 1, 100),
    passive("slowed_enemies6", 1, 44),
    passive("slowed_enemies8", 1, 44),
    passive("slowed_enemies10", 1, 44),
    passive("intelligence41__", 1, 100),
    passive("minion_reservation6", 1, 100),
    passive("minion_reservation2___", 45, 100),
    passive("minion_reservation7_", 45, 100),
    passive("minion_reservation8", 45, 100),
  ],
};
const hash = (id: string) => tree.byId.get(id)!.hash;
const names = (nodes: { name: string }[] = []) =>
  nodes.map((node) => node.name);
const old = ["slowed_enemies6", "slowed_enemies8", "slowed_enemies10"];

it("lê os nós com o número do PoB, o nome nos dois idiomas e as ligações", () => {
  const army = tree.byId.get("minion_reservation2___");
  expect(army).toEqual({
    id: "minion_reservation2___",
    hash: 47420,
    name: "Expendable Army",
    namePt: "Exército Descartável",
    notable: true,
    free: false,
  });
  expect(tree.links.get(47420)?.has(752)).toBe(true);
  expect(tree.links.get(752)?.has(47420)).toBe(true);
});

it("só conta como respec o nó que sai e não volta", () => {
  expect(respecLevels(plan)).toEqual([45]);
  const leveling = {
    ...plan,
    passives: [
      passive("spells18", 2, 9),
      passive("spells18", 10, 100),
      passive("spells15", 3, 100),
    ],
  };
  expect(respecLevels(leveling)).toEqual([]);
});

it("avisa ao chegar no nível, não antes", () => {
  expect(guideRespec(plan, tree, 44)).toBeNull();
  const respec = guideRespec(plan, tree, 45);
  expect(respec?.atLevel).toBe(45);
  expect(names(respec?.leave)).toEqual(["Duration", "Duration", "Chronomancy"]);
  expect(names(respec?.take)).toEqual([
    "Expendable Army",
    "Minion Damage and Duration",
    "Minion Damage",
  ]);
  expect(respec?.first).toEqual([]);
});

it("não confunde com a troca os nós que o guia só pega depois", () => {
  const longer = {
    ...plan,
    passives: [...plan.passives, passive("minion_reservation9", 45, 100)],
  };
  expect(guideRespec(longer, tree, 45)?.take).toHaveLength(3);
});

it("diz o caminho que falta até os nós novos", () => {
  const owned = { level: 44, hashes: ["attributes83", ...old].map(hash) };
  const respec = guideRespec(plan, tree, 45, owned);
  expect(names(respec?.first)).toEqual(["Attribute", "Minion Damage"]);

  const near = [...owned.hashes, 23382, 9065];
  expect(
    guideRespec(plan, tree, 45, { level: 44, hashes: near })?.first,
  ).toEqual([]);
});

it("some quando a build importada depois do nível já devolveu os nós", () => {
  const done = { level: 45, hashes: [hash("attributes83")] };
  expect(guideRespec(plan, tree, 46, done)).toBeNull();
  // A de antes do nível não prova nada: o jogador pode ter pegado os nós depois.
  expect(guideRespec(plan, tree, 46, { ...done, level: 30 })).not.toBeNull();
  const half = { level: 45, hashes: [hash("slowed_enemies10")] };
  expect(names(guideRespec(plan, tree, 46, half)?.leave)).toEqual([
    "Chronomancy",
  ]);
});

it("junta os repetidos e põe os notáveis primeiro", () => {
  const rows = groupNodes(guideRespec(plan, tree, 45)!.leave);
  expect(rows.map((row) => [row.node.name, row.count])).toEqual([
    ["Chronomancy", 1],
    ["Duration", 2],
  ]);
});
