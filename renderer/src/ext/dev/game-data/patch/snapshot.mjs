// @ts-check
/**
 * O que os textos escritos à mão dizem sai de três lugares do jogo: o glossário, as passivas do Atlas e
 * as áreas. O retrato guarda como eles eram quando os textos foram conferidos (`snapshot.json`), e a
 * comparação aponta quais textos rever (`basis.json` liga cada texto ao que ele usa).
 */
import fs from "node:fs";
import path from "node:path";
import { EXT_DATA, HERE, readJson } from "./files.mjs";

const SITE = "https://repoe-fork.github.io/poe2";
const FILE = path.join(HERE, "snapshot.json");

/**
 * @typedef {{ en: string, pt: string, text: string }} Entry
 * @typedef {{ glossary: Record<string, Entry>, atlas: Record<string, Entry>, areas: Record<string, Entry> }} Snapshot
 * @typedef {{ glossary?: string[], atlas?: string[], words?: string[] }} Basis
 */

/** "[Undead|mortos-vivos] [Essence]" vira "mortos-vivos Essence". */
export const plain = (/** @type {unknown} */ text) =>
  String(text ?? "")
    .replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

/** @returns {Promise<Record<string, any>>} */
async function load(/** @type {string} */ file) {
  const response = await fetch(`${SITE}/${file}.min.json`);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return /** @type {Promise<Record<string, any>>} */ (response.json());
}

/** As áreas que os textos citam pelo id do log. */
export function trackedAreas() {
  const data = readJson(path.join(EXT_DATA, "endgame/endgame.json"));
  return new Set([
    ...data.objectives.flatMap((/** @type {any} */ o) => o.seen ?? []),
    ...data.bosses.flatMap((/** @type {any} */ b) => b.areas ?? []),
  ]);
}

/** @returns {Promise<Snapshot>} */
export async function fetchSnapshot() {
  const [terms, termsPt, atlas, atlasPt, areas, areasPt] = await Promise.all(
    ["keywords", "passive_skill_trees/Atlas", "world_areas"].flatMap((file) => [
      load(file),
      load(`Portuguese/${file}`),
    ]),
  );
  const tracked = trackedAreas();
  /** @type {(entries: [string, Entry][]) => Record<string, Entry>} */
  const sorted = (entries) =>
    Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    glossary: sorted(
      Object.entries(terms).map(([id, term]) => [
        id,
        {
          en: plain(term.term),
          pt: plain(termsPt[id]?.term),
          text: plain(term.definition),
        },
      ]),
    ),
    atlas: sorted(
      Object.entries(atlas.passives)
        .filter(([, node]) => node.is_notable)
        .map(([key, node]) => [
          node.id,
          {
            en: plain(node.name),
            pt: plain(atlasPt.passives[key]?.name),
            text: JSON.stringify(node.stats),
          },
        ]),
    ),
    areas: sorted(
      Object.entries(areas)
        .filter(([id]) => tracked.has(id.toLowerCase()))
        .map(([id, area]) => [
          id.toLowerCase(),
          {
            en: plain(area.name),
            pt: plain(areasPt[id]?.name),
            text: `área de nível ${area.area_level ?? "?"}`,
          },
        ]),
    ),
  };
}

/** @returns {Snapshot} */
export const savedSnapshot = () => readJson(FILE);

/** Uma linha por entrada, para o git mostrar o que mudou. */
export function saveSnapshot(/** @type {Snapshot} */ snapshot) {
  const parts = Object.entries(snapshot).map(([name, entries]) => {
    const lines = Object.entries(entries).map(
      ([id, entry]) => `  ${JSON.stringify(id)}: ${JSON.stringify(entry)}`,
    );
    return ` ${JSON.stringify(name)}: {\n${lines.join(",\n")}\n }`;
  });
  fs.writeFileSync(FILE, `{\n${parts.join(",\n")}\n}\n`);
}

/** @returns {Record<string, Basis>} */
export const readBasis = () => readJson(path.join(HERE, "basis.json"));

/** Todo texto escrito à mão, com o id que o basis.json usa e o nome para o relatório. */
export function handWritten() {
  const endgame = readJson(path.join(EXT_DATA, "endgame/endgame.json"));
  const guide = readJson(path.join(EXT_DATA, "endgame/guide.json"));
  const { mechanics } = readJson(path.join(EXT_DATA, "endgame/mechanics.json"));
  /** @type {(kind: string, list: any[], file: string) => { id: string, name: string, file: string, areas: string[] }[]} */
  const of = (kind, list, file) =>
    list.map((item) => ({
      id: `${kind}/${item.id ?? item.points}`,
      name: item.name?.pt ?? `${item.points} pontos de ascendência`,
      file,
      areas: item.areas ?? item.seen ?? [],
    }));
  return [
    ...of("mechanics", mechanics, "endgame/mechanics.json"),
    ...of("bosses", endgame.bosses, "endgame/endgame.json"),
    ...of("objectives", endgame.objectives, "endgame/endgame.json"),
    ...of("trials", endgame.trials, "endgame/endgame.json"),
    ...of("tips", endgame.tips, "endgame/endgame.json"),
    ...of("stages", guide.stages, "endgame/guide.json"),
    ...of("rewards", guide.rewards, "endgame/guide.json"),
    ...of(
      "atlas",
      [{ id: "route", name: { pt: "Rota das passivas do Atlas" } }],
      "endgame/guide.json",
    ),
  ];
}
