// @ts-check
/**
 * Nome das gemas, dos arquivos do jogo (RePoE do PoE 2; dados © Grinding Gear Games):
 *
 *   gem-names.json     id interno -> nome em inglês, só dos que `gemDisplayName` erraria
 *                      (`SupportGemMartialTempo` é "Rapid Attacks I"; o `.build` só traz o id)
 *   gem-names.pt.json  nome em inglês -> nome em português do jogo, só dos que faltam ou estão
 *                      diferentes nos dados do EE2
 *
 *   node src/ext/dev/game-data/build-gem-names.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public",
);
const SITE = "https://repoe-fork.github.io/poe2";

/** @returns {Promise<Record<string, { name: string }>>} */
async function baseItems(/** @type {string} */ lang) {
  const url = `${SITE}/${lang}base_items.min.json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return /** @type {Promise<Record<string, { name: string }>>} */ (
    response.json()
  );
}
const [bases, basesPt] = await Promise.all([
  baseItems(""),
  baseItems("Portuguese/"),
]);

/** O mesmo que `gemDisplayName` em core/build-checker/gem-names.ts. */
const guess = (/** @type {string} */ id) =>
  id
    .replace(/^(SkillGem|SupportGem)/, "")
    .replace(/WeaponSkill$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/ Two$/, " II")
    .replace(/ Three$/, " III")
    .replace(/ Four$/, " IV");
/** "Spectre: {0}" é um molde: o jogo põe ali o nome do monstro. */
const mould = (/** @type {string} */ name) => name.replace(/: \{0\}\s*$/, "");

/** @type {Map<string, string>} */
const ee2 = new Map();
for (const line of fs
  .readFileSync(path.join(PUBLIC, "data/pt/items.ndjson"), "utf8")
  .split("\n")) {
  if (!line.includes('"GEM"')) continue;
  const item = JSON.parse(line);
  if (!ee2.has(item.refName)) ee2.set(item.refName, item.name);
}

/** @type {Record<string, string>} */
const names = {};
/** @type {Record<string, string>} */
const local = {};
for (const [key, base] of Object.entries(bases)) {
  const id = key.split("/").pop() ?? "";
  if (!/^(SkillGem|SupportGem)/.test(id) || !base.name) continue;
  const name = mould(base.name);
  // "[DNT-UNUSED] …" nunca entrou no jogo.
  if (/[{[]/.test(name)) continue;
  if (name !== guess(id)) names[id] = name;
  const pt = mould(basesPt[key]?.name ?? "");
  if (pt && !/[{[]|^WIP/.test(pt) && ee2.get(name) !== pt) local[name] ??= pt;
}
// O mesmo nome em várias gemas ("Mace Strike"): se uma delas já é a do EE2, vale a do EE2.
for (const [key, base] of Object.entries(bases)) {
  const pt = basesPt[key]?.name;
  if (/(SkillGem|SupportGem)[^/]*$/.test(key) && ee2.get(base.name) === pt)
    Reflect.deleteProperty(local, base.name);
}

function save(/** @type {string} */ file, /** @type {typeof names} */ table) {
  const sorted = Object.fromEntries(
    Object.entries(table).sort(([a], [b]) => a.localeCompare(b)),
  );
  fs.writeFileSync(
    path.join(PUBLIC, "ext-data/reference", file),
    `${JSON.stringify(sorted, null, 1)}\n`,
  );
  console.log(`${file}: ${Object.keys(sorted).length} nomes`);
}
save("gem-names.json", names);
save("gem-names.pt.json", local);
