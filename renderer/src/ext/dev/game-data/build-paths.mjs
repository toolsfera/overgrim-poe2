// @ts-check
/**
 * O caminho de cada tipo de build (ext-data/build-checker/paths.json): que habilidade usar em cada
 * faixa de nível, os suportes na ordem em que mais rendem e os notáveis que combinam.
 *
 * As habilidades são escolha nossa, em paths/skills.mjs. A ordem dos suportes é medida no motor do Path of
 * Building instalado, num personagem simples: sem passivas, com a arma da faixa. O nível de cada gema e
 * os notáveis vêm dos dados dele. Rodar de novo a cada patch, no Windows, com o PoB instalado:
 *
 *   node src/ext/dev/game-data/build-paths.mjs [tipo | --passives]
 */
import { fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PATHS, SKIP_SUPPORTS, STAGES } from "./paths/skills.mjs";
import { passivesFor } from "./paths/passives.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../../..");
const DATA = path.join(ROOT, "renderer/public/ext-data");
const POB =
  process.env.POB_DIR ??
  path.join(process.env.APPDATA ?? "", "Path of Building Community (PoE2)");
const read = (/** @type {string} */ file) =>
  JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));

/** @type {any[]} */
const gems = read("reference/gems.json").gems;
const byName = new Map(gems.map((gem) => [gem.name, gem]));
const { bases } = read("reference/bases.json");

/** Nível de personagem que cada nível de gema pede (igual em todas as habilidades). */
export const GEM_LEVELS = [
  1, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90,
];
export const gemLevelAt = (/** @type {number} */ level) =>
  GEM_LEVELS.filter((needed) => needed <= level).length;
/** O nível em que a gema abre: a classe dela é o nível mínimo da gema bruta. */
export const opensAt = (/** @type {{ tier: number }} */ gem) =>
  GEM_LEVELS[Math.max(1, gem.tier) - 1];

/** Id da gema no PoB, pelo nome. */
const gemsLua = fs.readFileSync(path.join(POB, "Data/Gems.lua"), "utf8");
const ids = new Map(
  [...gemsLua.matchAll(/\["(Metadata[^"]+)"\] = \{\s+name = "([^"]+)"/g)].map(
    ([, id, name]) => [name, id],
  ),
);

const user = fs.mkdtempSync(path.join(os.tmpdir(), "ext-paths-"));
const child = fork(
  path.join(ROOT, "main/src/ext/pob-engine/worker.ts"),
  [POB, path.join(DATA, "pob-engine")],
  {
    cwd: POB,
    env: {
      SystemRoot: process.env.SystemRoot,
      PATH: process.env.PATH,
      POB_ENGINE_USER: user + path.sep,
    },
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  },
);
let last = 0;
/** @returns {Promise<any>} */
const ask = (/** @type {object} */ request) =>
  new Promise((resolve, reject) => {
    const id = ++last;
    const onMessage = (/** @type {any} */ reply) => {
      if (reply.id !== id) return;
      child.off("message", onMessage);
      const answer = JSON.parse(reply.text);
      if (answer.ok) resolve(answer.result);
      else reject(new Error(answer.detail));
    };
    child.on("message", onMessage);
    child.send({ id, text: JSON.stringify(request) });
  });

/** A melhor base comum que o nível permite. */
function weaponAt(/** @type {string} */ type, /** @type {number} */ level) {
  // Bordão e cajado têm o mesmo tipo nos dados; o nome separa.
  const quarter = type === "Quarterstaff";
  return Object.values(bases)
    .filter(
      (/** @type {any} */ b) =>
        b.type === (quarter ? "Staff" : type) &&
        b.level <= level &&
        b.name.endsWith("Quarterstaff") === quarter,
    )
    .sort((/** @type {any} */ a, /** @type {any} */ b) => b.level - a.level)[0]
    ?.name;
}

function buildXml(
  /** @type {any} */ kind,
  /** @type {number} */ level,
  /** @type {string} */ skill,
  /** @type {string[]} */ supports,
) {
  const items = [kind.weapon, kind.offhand].filter(Boolean).map((type, i) => {
    const base = weaponAt(type, level);
    return `<Item id="${i + 1}">\nRarity: RARE\nx\n${base}\nQuality: 0\nLevelReq: 1\nImplicits: 0\n</Item>`;
  });
  const gem = (/** @type {string} */ name, /** @type {number} */ at) =>
    `<Gem gemId="${ids.get(name)}" nameSpec="${name}" level="${at}" quality="0" enabled="true" count="1" enableGlobal1="true" enableGlobal2="true"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2>
<Build level="${level}" targetVersion="0_1" className="${kind.className}" ascendClassName="None" mainSocketGroup="1"/>
<Tree activeSpec="1"><Spec treeVersion="1_0" classId="${kind.classId}" ascendClassId="0" nodes=""/></Tree>
<Skills activeSkillSet="1"><SkillSet id="1"><Skill enabled="true" label="">
${[gem(skill, gemLevelAt(level)), ...supports.map((name) => gem(name, 1))].join("\n")}
</Skill></SkillSet></Skills>
<Items activeItemSet="1">${items.join("\n")}
<ItemSet id="1"><Slot name="Weapon 1" itemId="1"/>${kind.offhand ? '<Slot name="Weapon 2" itemId="2"/>' : ""}</ItemSet></Items>
</PathOfBuilding2>`;
}

/** Suporte de outro elemento, ou que pede colar no inimigo a quem joga de longe. */
const strays = (/** @type {any} */ kind, /** @type {any} */ gem) => {
  const element =
    / (?:Attunement|Mastery)$/.test(gem.name) && gem.name.split(" ")[0];
  if (element) return element !== kind.element;
  return gem.family === "Close Combat" && !["melee", "crit"].includes(kind.id);
};
/** Ajudantes cujo dano vale medir; os outros entram pelo efeito. */
const HITS = new Set(["damage", "boss", "combo"]);

/** Os suportes que mais somam, um por vez, já contando os anteriores. */
async function bestSupports(
  /** @type {any} */ kind,
  /** @type {any} */ stage,
  /** @type {string} */ skill,
  count = stage.supports,
) {
  /** @type {{ name: string, gain: number }[]} */
  const chosen = [];
  while (chosen.length < count) {
    await ask({
      op: "load",
      xml: buildXml(
        kind,
        stage.level,
        skill,
        chosen.map((s) => s.name),
      ),
    });
    const { damage, options } = await ask({ op: "supports", index: 1 });
    if (!damage) return { damage: 0, supports: [] };
    const families = new Set(
      chosen.map((s) => byName.get(s.name)?.family ?? s.name),
    );
    const next = options
      .filter((/** @type {any} */ o) => {
        const gem = byName.get(o.name);
        return (
          gem &&
          !o.lineage &&
          gem.tier >= 1 &&
          gem.tier <= stage.supportTier &&
          !SKIP_SUPPORTS.has(gem.family ?? o.name) &&
          !strays(kind, gem) &&
          !families.has(gem.family ?? o.name) &&
          o.gain > 0.5
        );
      })
      .sort(
        (/** @type {any} */ a, /** @type {any} */ b) =>
          b.gain - a.gain || (a.name < b.name ? -1 : 1),
      );
    if (process.env.SHOW)
      console.info(
        `  ${skill} L${stage.level} +${chosen.length}:`,
        next
          .slice(0, 7)
          .map((/** @type {any} */ o) => `${o.name} ${Math.round(o.gain)}%`)
          .join(", "),
      );
    if (!next.length) break;
    chosen.push({ name: next[0].name, gain: Math.round(next[0].gain) });
  }
  return { damage: 1, supports: chosen };
}

const [, , arg] = process.argv;
/** Só refaz as passivas e ascendências, sem medir. */
const onlyPassives = arg === "--passives";
const only = onlyPassives ? undefined : arg;
const file = path.join(DATA, "build-checker/paths.json");
const before = fs.existsSync(file) ? read("build-checker/paths.json") : {};
const known = read("reference/passives.json").nodes;
/** @type {Record<string, unknown>} */
const paths = {};
for (const kind of PATHS) {
  if (only && kind.id !== only) continue;
  if (onlyPassives) {
    paths[kind.id] = {
      stages: before.paths[kind.id].stages,
      ...passivesFor(kind, POB, known),
    };
    continue;
  }
  const stages = [];
  for (const [at, stage] of STAGES.entries()) {
    const { main, extra } = kind.stages[at];
    const skills = [];
    for (const [i, entry] of [main, ...extra].entries()) {
      const name = typeof entry === "string" ? entry : entry.name;
      const gem = byName.get(name);
      if (!gem) throw new Error(`gema desconhecida: ${name}`);
      if (opensAt(gem) > stage.from)
        throw new Error(`${name} só abre no nível ${opensAt(gem)}`);
      if (i > 0) {
        const supports = HITS.has(entry.why)
          ? (await bestSupports(kind, stage, name, Math.min(2, stage.supports)))
              .supports
          : [];
        skills.push({ name, why: entry.why, supports });
        continue;
      }
      const { damage, supports } = await bestSupports(kind, stage, name);
      if (!damage) console.warn(`${kind.id}: ${name} sem dano medido`);
      skills.push({ name, supports });
    }
    stages.push({ from: stage.from, skills });
  }
  paths[kind.id] = { stages, ...passivesFor(kind, POB, known) };
}
child.kill();
fs.rmSync(user, { recursive: true, force: true });
const manifest = fs.readFileSync(path.join(POB, "manifest.xml"), "utf8");
const out = {
  source: {
    from: "Medido no Path of Building Community (PoE 2), licença MIT; dados do jogo © Grinding Gear Games",
    pob: /<Version [^>]*number="([^"]+)"/.exec(manifest)?.[1] ?? "",
  },
  paths,
};
if (only) {
  // Só um tipo: troca o dele e deixa os outros.
  out.paths = Object.fromEntries(
    PATHS.flatMap(({ id }) => {
      const value = paths[id] ?? before.paths?.[id];
      return value ? [[id, value]] : [];
    }),
  );
}
fs.writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
