// @ts-check
/**
 * O que o Path of Building não traz das gemas, dos arquivos do jogo (RePoE do PoE 2; dados
 * © Grinding Gear Games). Roda depois de build-reference-data.mjs, que refaz o gems.json:
 *
 *   gems.json                  ganha o grupo de cada gema na lista de corte (Elemental, Oculto...),
 *                              os nomes com acento como o jogo escreve e as que faltam
 *   gem-descriptions.pt.json   nome em inglês -> descrição em português
 *
 *   node src/ext/dev/game-data/build-gem-details.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/reference",
);
const SITE = "https://repoe-fork.github.io/poe2";

/** @returns {Promise<Record<string, any>>} */
async function load(/** @type {string} */ file) {
  const response = await fetch(`${SITE}/${file}.min.json`);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return /** @type {Promise<Record<string, any>>} */ (response.json());
}
const [cuts, cutsPt, skills, skillsPt] = await Promise.all([
  load("skill_gems"),
  load("Portuguese/skill_gems"),
  load("skills"),
  load("Portuguese/skills"),
]);

/** "[Hit|atingir]" e "[Minion]" são links do jogo: fica o texto. */
const plain = (/** @type {string | undefined} */ text) =>
  text
    ?.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1")
    // Link aberto e nunca fechado no texto do jogo ("[Hit|ataques").
    .replace(/\[(?:\w+\|)?/g, "")
    .replace(/\s+/g, " ")
    .trim();
const bare = (/** @type {string} */ name) =>
  name.normalize("NFD").replace(/\p{Diacritic}/gu, "");
const describe = (
  /** @type {any} */ gem,
  /** @type {Record<string, any>} */ table,
) =>
  plain(
    gem?.support_text ??
      table[gem?.grants_skills?.[0]]?.active_skill?.description,
  );

const file = path.join(OUT, "gems.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));
/** @type {Map<string, any>} */
const ours = new Map(
  data.gems.map((/** @type {any} */ g) => [bare(g.name), g]),
);
/** @type {Record<string, string>} */
const pt = {};
const added = [];

for (const [key, gem] of Object.entries(cuts)) {
  const name = gem.base_item.display_name.replace(/: \{0\}\s*$/, "");
  // "Coming Soon" são lugares guardados na lista, sem gema.
  if (/[{[]|^Coming Soon$/.test(name)) continue;
  let own = ours.get(bare(name));
  if (!own && gem.crafting_level > 0) {
    const skill = skills[gem.grants_skills?.[0]] ?? {};
    const need = gem.requirement_weights;
    own = {
      name,
      type: gem.gem_type === "support" ? "Support" : "Buff",
      support: gem.gem_type === "support" || undefined,
      tags: [],
      str: need.strength || undefined,
      dex: need.dexterity || undefined,
      int: need.intelligence || undefined,
      tier: gem.crafting_level,
      maxLevel: gem.gem_type === "support" ? 1 : 20,
      description: describe(gem, skills),
      skillTypes: skill.active_skill?.types,
      require: skill.support_gem?.allowed_types,
      exclude: skill.support_gem?.excluded_types,
    };
    data.gems.push(own);
    ours.set(bare(name), own);
    added.push(name);
  }
  if (!own) continue;
  own.name = name;
  if (gem.crafting_level > 0) own.groups = gem.crafting_types;
  const text = describe(cutsPt[key], skillsPt);
  if (text) pt[name] ??= text;
}

fs.writeFileSync(file, `${JSON.stringify(data)}\n`);
const sorted = Object.fromEntries(
  Object.entries(pt).sort(([a], [b]) => a.localeCompare(b)),
);
fs.writeFileSync(
  path.join(OUT, "gem-descriptions.pt.json"),
  `${JSON.stringify(sorted, null, 1)}\n`,
);
console.log(
  `${Object.keys(sorted).length} descrições; novas: ${added.join(", ") || "nenhuma"}`,
);
