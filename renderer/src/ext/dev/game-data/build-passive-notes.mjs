// @ts-check
/**
 * Figura e texto das notáveis de ascendência, em inglês e português. O RePoE do PoE 2 traz os números
 * de cada nó e, em outro arquivo, a frase de cada número; aqui os dois se juntam. Rodar a cada patch.
 *
 *   node src/ext/dev/game-data/build-passive-notes.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { iconPath, LANGS, plain, repoe } from "./repoe-passives.mjs";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/reference/passive-notes.json",
);
/** A frase própria das passivas vale mais que a geral. */
const FILES = ["passive_skill_stat_descriptions", "stat_descriptions"];

/** @typedef {{ condition: { min?: number, max?: number, negated?: boolean }[], format: string[], index_handlers: string[][], string: string }} Variant */

const round = (/** @type {number} */ value, /** @type {number} */ digits) =>
  Number(value.toFixed(digits));
/** @type {Record<string, (value: number) => number>} */
const HANDLERS = {
  "add_one": (v) => v + 1,
  "negate": (v) => -v,
  "double": (v) => v * 2,
  "30%_of_value": (v) => v * 0.3,
  "60%_of_value": (v) => v * 0.6,
  "divide_by_one_hundred": (v) => v / 100,
  "divide_by_one_hundred_2dp": (v) => round(v / 100, 2),
  "divide_by_one_hundred_2dp_if_required": (v) => round(v / 100, 2),
  "divide_by_ten_0dp": (v) => round(v / 10, 0),
  "divide_by_ten_1dp": (v) => round(v / 10, 1),
  "divide_by_ten_1dp_if_required": (v) => round(v / 10, 1),
  "milliseconds_to_seconds": (v) => round(v / 1000, 2),
  "milliseconds_to_seconds_0dp": (v) => round(v / 1000, 0),
  "milliseconds_to_seconds_1dp": (v) => round(v / 1000, 1),
  "milliseconds_to_seconds_2dp": (v) => round(v / 1000, 2),
  "milliseconds_to_seconds_2dp_if_required": (v) => round(v / 1000, 2),
  "per_minute_to_per_second": (v) => round(v / 60, 1),
  "per_minute_to_per_second_0dp": (v) => round(v / 60, 0),
  "per_minute_to_per_second_1dp": (v) => round(v / 60, 1),
  "per_minute_to_per_second_2dp": (v) => round(v / 60, 2),
  "per_minute_to_per_second_2dp_if_required": (v) => round(v / 60, 2),
  "multiplicative_damage_modifier": (v) => v + 100,
  "passive_hash": (v) => v,
  "canonical_stat": (v) => v,
};

function fits(/** @type {Variant} */ variant, /** @type {number[]} */ values) {
  return variant.condition.every((rule, i) => {
    const inside =
      (rule.min ?? -Infinity) <= values[i] &&
      values[i] <= (rule.max ?? Infinity);
    return rule.negated ? !inside : inside;
  });
}

const [tree, treePt, items, itemsPt, ...tables] = await Promise.all([
  repoe(LANGS.en, "passive_skill_trees/Default"),
  repoe(LANGS.pt, "passive_skill_trees/Default"),
  repoe(LANGS.en, "base_items"),
  repoe(LANGS.pt, "base_items"),
  ...Object.entries(LANGS).flatMap(([lang, dir]) =>
    FILES.map(async (file) => ({
      lang,
      rows: await repoe(dir, `stat_translations/${file}`),
    })),
  ),
]);

/** @type {Record<string, Map<string, { ids: string[], variants: Variant[] }>>} */
const phrases = { en: new Map(), pt: new Map() };
for (const { lang, rows } of tables)
  for (const row of rows) {
    const variants = row[lang === "en" ? "English" : "Portuguese"];
    if (!variants) continue;
    for (const id of row.ids)
      if (!phrases[lang].has(id))
        phrases[lang].set(id, { ids: row.ids, variants });
  }

/** @returns {string[]} */
function describe(
  /** @type {string} */ lang,
  /** @type {Record<string, number>} */ stats,
) {
  const lines = [];
  const used = new Set();
  for (const id of Object.keys(stats)) {
    if (used.has(id)) continue;
    const phrase = phrases[lang].get(id);
    if (!phrase) continue;
    phrase.ids.forEach((other) => used.add(other));
    const values = phrase.ids.map((other) => stats[other] ?? 0);
    const variant = phrase.variants.find((v) => fits(v, values));
    if (!variant?.string) continue;
    // Conversão nova: melhor ficar sem a frase do que com o número errado.
    const odd = variant.index_handlers.flat().find((name) => !HANDLERS[name]);
    if (odd) {
      console.warn(`conversão nova, frase de fora: ${odd} (${id})`);
      continue;
    }
    const shown = values.map((value, i) => {
      let out = value;
      for (const name of variant.index_handlers[i] ?? [])
        out = HANDLERS[name](out);
      const text = lang === "pt" ? String(out).replace(".", ",") : String(out);
      if (variant.format[i] === "ignore") return "";
      return variant.format[i]?.startsWith("+") && out >= 0 ? `+${text}` : text;
    });
    lines.push(
      ...plain(
        variant.string.replace(/\{(\d*)(?::[^}]*)?\}/g, (_, i) => shown[+i]),
      ).split("\n"),
    );
  }
  return lines;
}

/** O que não é número: a habilidade que o nó dá, os pontos de arma e as opções de escolha. */
function extras(/** @type {string} */ lang, /** @type {any} */ node) {
  const pt = lang === "pt";
  const passives = (pt ? treePt : tree).passives;
  const skill = (pt ? itemsPt : items)[node.granted_skill]?.name;
  const options = (node.variants ?? [])
    .map((/** @type {number} */ v) => plain(passives[v]?.name ?? ""))
    .filter(Boolean);
  return [
    skill && `${pt ? "Concede a habilidade" : "Grants the skill"} ${skill}`,
    node.weapon_set_points &&
      `${node.weapon_set_points} ${pt ? "pontos de conjunto de armas" : "Weapon Set points"}`,
    options.length &&
      `${pt ? "Escolha uma opção" : "Pick one option"}: ${options.join(", ")}`,
  ].filter(Boolean);
}
/** Nó que o jogo ainda não usa. */
const UNUSED = "DNT";

/** @type {Record<string, unknown>} */
const notes = {};
let silent = 0;
for (const node of Object.values(tree.passives)) {
  if (!node.id?.startsWith("Ascendancy")) continue;
  if (!node.is_notable && !node.is_keystone) continue;
  if (node.name.includes(UNUSED)) continue;
  const of = (/** @type {string} */ lang) => [
    ...extras(lang, node),
    ...describe(lang, node.stats ?? {}).filter((x) => !x.includes(UNUSED)),
  ];
  const [en, pt] = [of("en"), of("pt")];
  if (!en.length) silent++;
  notes[node.id] = {
    icon: iconPath(node.icon),
    ...(en.length && { en, pt: pt.length ? pt : en }),
  };
}
fs.writeFileSync(OUT, `${JSON.stringify(notes)}\n`);
console.log(
  `${Object.keys(notes).length} notáveis, ${silent} sem frase, ${Math.round(fs.statSync(OUT).size / 1024)} KB`,
);
