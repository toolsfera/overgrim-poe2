// Gera os dados de consulta do addon (estilo poe2db, sem sair do jogo).
// Rodar de novo a cada patch do jogo, junto com build-crafting-data.mjs.
//
// Do Path of Building do PoE 2 (MIT; dados do jogo © Grinding Gear Games):
//   public/ext-data/reference/bases.json        bases de item: defesas, dano, requisitos, implícitos
//   public/ext-data/reference/unique-mods.json  mods de cada único (versão atual)
//   public/ext-data/reference/gems.json         gemas: tipo, tags, atributo, tier, descrição
//   public/ext-data/reference/areas.json        recompensas permanentes de missão (QuestRewards.lua)
// Do RePoE do PoE 2 (exportação dos arquivos do jogo; dados © Grinding Gear Games):
//   public/ext-data/reference/areas.json        áreas da campanha: ato, nível, cidade, teleporte
//
// Atalho que faz tudo: bash src/ext/dev/game-data/update-game-data.sh
//
// Uso (na pasta renderer), com as cópias que o update-game-data.sh baixa:
//   node src/ext/dev/game-data/build-reference-data.mjs --pob /tmp/pob2 --repoe /tmp/repoe2

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readAssignments, readLuaTable } from "./lua-table.mjs";
import { baseTypeOf } from "./pob-names.mjs";
import {
  campaignReleaseAreas,
  campaignSources,
  completeCampaignRelease,
} from "./campaign-release.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, "../../../../public/ext-data/reference");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function gitCommit(dir) {
  try {
    return execFileSync("git", ["-C", dir, "log", "-1", "--format=%H %cI"], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "desconhecido";
  }
}

/** Remove chaves sem valor para o JSON sair enxuto. */
function compact(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length)
      continue;
    out[k] = v;
  }
  return out;
}

function range(min, max) {
  return min || max ? [min ?? 0, max ?? min ?? 0] : undefined;
}

/** Uma base do PoB no formato do addon. */
export function readBase(base) {
  const req = base.req ?? {};
  const a = base.armour;
  const w = base.weapon;
  const f = base.flask;
  const c = base.charm;
  return compact({
    name: base.name,
    ...baseTypeOf(base),
    level: req.level ?? 1,
    str: req.str,
    dex: req.dex,
    int: req.int,
    sockets: base.socketLimit,
    implicits: base.implicit
      ? base.implicit.split("\n").filter((l) => l.trim())
      : [],
    armour: a
      ? compact({
          armour: a.Armour,
          evasion: a.Evasion,
          energyShield: a.EnergyShield,
          block: a.BlockChance,
          // O PoB guarda a penalidade como fração (0.03 = 3%).
          movement:
            a.MovementPenalty !== undefined
              ? Math.round(a.MovementPenalty * 1000) / 10
              : undefined,
        })
      : undefined,
    weapon: w
      ? compact({
          physical: range(w.PhysicalMin, w.PhysicalMax),
          fire: range(w.FireMin, w.FireMax),
          cold: range(w.ColdMin, w.ColdMax),
          lightning: range(w.LightningMin, w.LightningMax),
          chaos: range(w.ChaosMin, w.ChaosMax),
          crit: w.CritChanceBase,
          aps: w.AttackRateBase,
          reload: w.ReloadTimeBase,
        })
      : undefined,
    flask: f
      ? compact({
          life: f.life,
          mana: f.mana,
          duration: f.duration,
          chargesUsed: f.chargesUsed,
          chargesMax: f.chargesMax,
        })
      : c
        ? compact({
            duration: c.duration,
            chargesUsed: c.chargesUsed,
            chargesMax: c.chargesMax,
            buff: Array.isArray(c.buff) ? c.buff : undefined,
          })
        : undefined,
  });
}

async function buildBases(pob) {
  const bases = [];
  const seen = new Set();
  const dir = join(pob, "src/Data/Bases");
  for (const file of (await readdir(dir)).sort()) {
    if (!file.endsWith(".lua")) continue;
    const source = await readFile(join(dir, file), "utf8");
    for (const base of Object.values(readAssignments(source, 'itemBases["'))) {
      // "hidden" são bases só de únicos: não caem como base normal.
      if (!base?.name || !base.type || base.hidden || seen.has(base.name))
        continue;
      seen.add(base.name);
      bases.push(readBase(base));
    }
  }
  return bases;
}

/** Linhas de cabeçalho dos únicos do PoB que não são mods. */
const UNIQUE_HEADER =
  /^(Source|League|Implicits|Variant|Selected [A-Za-z ]*Variant[A-Za-z ]*|Has Alt Variant[A-Za-z ]*|Limited to|Radius|Sockets|Version|Crafted|Allow Duplicate Variants|LevelReq|Requires Level|Left ring slot|Right ring slot): ?/;

/** "unique{Atziri's Vault}" vira "Atziri's Vault". */
function stripMarkup(text) {
  return text.replace(/\b[a-z]+\{([^}]*)\}/g, "$1").trim();
}

/** Variante "Pre 0.1.1" ou "Stun Threshold (Pre 0.4.0)": versão antiga do jogo. */
function isOldVersion(name) {
  return /(^|\()Pre \d/.test(name);
}

/**
 * Um único no formato de texto do PoB: nome, base, cabeçalhos e mods. Fica a
 * versão atual: `Version` e variantes "Pre x.y" saem. Quando sobram variantes de escolha
 * (ex.: o deus do Mapa Estelar), a linha guarda o nome da variante.
 */
export function readUnique(block) {
  const lines = block
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const [name, base, ...rest] = lines;
  if (!name || !base) return undefined;
  const variants = [];
  const versions = [];
  let implicitCount = 0;
  let source;
  let league;
  const raw = [];
  for (const line of rest) {
    if (/^Requires Level \d+$/.test(line)) continue;
    const header = UNIQUE_HEADER.exec(line);
    if (header) {
      const value = line.slice(header[0].length).trim();
      if (header[1] === "Variant") variants.push(value);
      else if (header[1] === "Version") versions.push(value);
      else if (header[1] === "Implicits") implicitCount = Number(value) || 0;
      else if (header[1] === "Source") source = stripMarkup(value);
      else if (header[1] === "League") league = value;
      continue;
    }
    raw.push(line);
  }
  const kept = variants
    .map((v, i) => ({ v, i: i + 1 }))
    .filter(({ v }) => !isOldVersion(v));
  // Só "Current" (ou nada) sobrou: as linhas da variante não levam rótulo.
  // Desde a 1.0 o PoB separa a versão do jogo (`{version:2}`) da variante de escolha.
  const current = versions.flatMap((v, i) => (isOldVersion(v) ? [] : [i + 1]));
  const choices = kept.filter(({ v }) => v !== "Current" && v !== "");
  const implicits = [];
  const mods = [];
  raw.forEach((line, index) => {
    let text = line;
    let lineVariants;
    let lineVersions;
    for (;;) {
      const m = /^\{([a-z]+)(?::([^}]*))?\}/.exec(text);
      if (!m) break;
      text = text.slice(m[0].length);
      if (m[1] === "variant") lineVariants = m[2].split(",").map(Number);
      if (m[1] === "version") lineVersions = m[2].split(",").map(Number);
    }
    if (lineVersions && !lineVersions.some((v) => current.includes(v))) return;
    text = stripMarkup(text);
    if (!text) return;
    let variant;
    if (lineVariants && variants.length) {
      const hits = kept.filter(({ i }) => lineVariants.includes(i));
      if (!hits.length) return;
      if (choices.length > 1 && hits.length < kept.length) {
        variant = hits.map(({ v }) => v).join(", ");
      }
    }
    (index < implicitCount ? implicits : mods).push(
      variant ? { text, variant } : { text },
    );
  });
  return compact({ name, base, implicits, mods, source, league });
}

async function buildUniqueMods(pob) {
  const out = [];
  const seen = new Set();
  const dir = join(pob, "src/Data/Uniques");
  for (const file of (await readdir(dir)).sort()) {
    if (!file.endsWith(".lua")) continue;
    const source = await readFile(join(dir, file), "utf8");
    for (const m of source.matchAll(/\[\[([\s\S]*?)\]\]/g)) {
      const unique = readUnique(m[1]);
      if (!unique || seen.has(unique.name)) continue;
      seen.add(unique.name);
      out.push(unique);
    }
  }
  return out;
}

/** Descrição de cada efeito de habilidade (Skills/*.lua), por id. */
/** Tipos de habilidade numa linha de primeiro nível da tabela ("\tskillTypes = { ... },"). */
function skillTypeList(chunk, field) {
  const line = new RegExp(`^\\t${field} = \\{(.*)\\},?$`, "m").exec(chunk);
  if (!line) return undefined;
  const types = [...line[1].matchAll(/SkillType\.(\w+)/g)].map((m) => m[1]);
  return types.length ? types : undefined;
}

/**
 * Descrição e tipos de cada habilidade (src/Data/Skills/*.lua). As tabelas usam identificadores do
 * Lua (SkillType.X): lemos as linhas de primeiro nível de cada uma. Os tipos são os que o PoB usa
 * para saber se um suporte serve na habilidade (calcLib.canGrantedEffectSupportActiveSkill):
 * `require`/`exclude` vêm em notação pós-fixa, com AND, OR e NOT.
 */
async function skillMeta(pob) {
  const out = new Map();
  const dir = join(pob, "src/Data/Skills");
  for (const file of await readdir(dir)) {
    if (!file.endsWith(".lua")) continue;
    const source = await readFile(join(dir, file), "utf8");
    for (const chunk of source.split(/^(?=skills\[")/m)) {
      const id = /^skills\["([^"]+)"\]/.exec(chunk);
      if (!id) continue;
      const text = /^\tdescription = "((?:[^"\\]|\\.)*)"/m.exec(chunk);
      out.set(id[1], {
        description: text
          ? text[1]
              .replace(/\\n/g, " ")
              .replace(/\\(.)/g, "$1")
              .replace(/ {2,}/g, " ")
          : undefined,
        skillTypes: skillTypeList(chunk, "skillTypes"),
        minionTypes: skillTypeList(chunk, "minionSkillTypes"),
        require: skillTypeList(chunk, "requireSkillTypes"),
        exclude: skillTypeList(chunk, "excludeSkillTypes"),
        ignoreMinionTypes:
          /^\tignoreMinionTypes = true/m.test(chunk) || undefined,
        cannotBeSupported:
          /^\tcannotBeSupported = true/m.test(chunk) || undefined,
      });
    }
  }
  return out;
}

async function buildGems(pob) {
  const source = await readFile(join(pob, "src/Data/Gems.lua"), "utf8");
  const gems = readLuaTable(source).value;
  const skills = await skillMeta(pob);
  const out = [];
  const seen = new Set();
  for (const gem of Object.values(gems)) {
    // "Spectre: {0}": o jogo põe ali o nome do monstro.
    if (gem?.name) gem.name = gem.name.replace(/: \{0\}\s*$/, "");
    if (!gem?.name || gem.name.includes("{") || seen.has(gem.name)) continue;
    seen.add(gem.name);
    const tags = Object.keys(gem.tags ?? {}).filter((t) => gem.tags[t]);
    const support = tags.includes("support");
    const meta = skills.get(gem.grantedEffectId);
    out.push(
      compact({
        name: gem.name,
        type: gem.gemType,
        support: support || undefined,
        tags: (gem.tagString ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        weapons: gem.weaponRequirements
          ? gem.weaponRequirements.split(",").map((w) => w.trim())
          : undefined,
        str: gem.reqStr || undefined,
        dex: gem.reqDex || undefined,
        int: gem.reqInt || undefined,
        tier: gem.Tier || undefined,
        maxLevel: gem.naturalMaxLevel,
        family: gem.gemFamily,
        description: meta?.description,
        skillTypes: support ? undefined : meta?.skillTypes,
        minionTypes: support ? undefined : meta?.minionTypes,
        require: support ? meta?.require : undefined,
        exclude: support ? meta?.exclude : undefined,
        ignoreMinionTypes: support ? meta?.ignoreMinionTypes : undefined,
        cannotBeSupported: support ? undefined : meta?.cannotBeSupported,
      }),
    );
  }
  return out;
}

/** "Halls Of The Dead" e "Halls of the Dead" são a mesma área. */
const areaKey = (name) => name.toLowerCase().replace(/^the /, "");

/**
 * Áreas da campanha (ids G<ato>_...), sem o mapa do mundo, juntando as
 * repetidas (G2_3, G2_3a...) numa só, com as recompensas de missão do PoB.
 * Recompensa de área que não existe mais (interlúdios antigos) fica de fora.
 */
async function buildAreas(pob, repoe) {
  const raw = JSON.parse(
    await readFile(join(repoe, "data/world_areas.json"), "utf8"),
  );
  const byKey = new Map();
  for (const [id, a] of Object.entries(raw)) {
    if (!/^G\d+_/.test(id) || /WorldMap/.test(id)) continue;
    const key = `${a.act}:${areaKey(a.name)}`;
    const prev = byKey.get(key);
    if (prev) {
      prev.waypoint ||= a.has_waypoint;
      prev.town ||= a.is_town;
      // O log do jogo escreve o id da variante em que o jogador entrou.
      prev.alias = [...(prev.alias ?? []), id];
      continue;
    }
    byKey.set(key, {
      id,
      name: a.name,
      act: a.act,
      level: a.area_level,
      town: a.is_town,
      waypoint: a.has_waypoint,
    });
  }
  const areas = [...byKey.values()].sort(
    (x, y) =>
      x.act - y.act ||
      Number(y.town) - Number(x.town) ||
      x.level - y.level ||
      x.id.localeCompare(y.id, "en", { numeric: true }),
  );
  const playableAreas = campaignReleaseAreas(areas);
  const byName = new Map(playableAreas.map((a) => [areaKey(a.name), a]));

  // O PoB tirou este arquivo em dezembro de 2026. Sem ele, valem as recompensas que já temos.
  const questFile = join(pob, "src/Data/QuestRewards.lua");
  if (!existsSync(questFile)) {
    const saved = JSON.parse(await readFile(join(OUT, "areas.json"), "utf8"));
    console.log("Recompensas da campanha: mantidas as do areas.json.");
    return completeCampaignRelease(playableAreas.map(tidyArea), saved.rewards);
  }
  const source = await readFile(questFile, "utf8");
  const rewards = [];
  const dropped = [];
  for (const r of readLuaTable(source).value) {
    const area = byName.get(areaKey(r.Area ?? ""));
    if (
      !area ||
      (!/^Act \d/.test(r.Description ?? "") && area.id !== "G_Endgame_Town")
    ) {
      dropped.push(`${r.Description}: ${r.Area} (${r.Info})`);
      continue;
    }
    // O PoB troca maiúsculas de duas linhas; a tradução procura o texto exato do jogo.
    const lines = (text) =>
      text
        .replace("Charm Charges Gained", "Charm Charges gained")
        .replace("increased Maximum Mana", "increased maximum Mana")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    rewards.push(
      compact({
        area: area.id,
        quest: r.Info,
        stats: r.Stat ? lines(r.Stat) : undefined,
        options: Array.isArray(r.Options) ? r.Options.map(lines) : undefined,
        points: r.questPoints,
      }),
    );
  }
  if (dropped.length) {
    console.log(
      `Recompensas sem área na campanha atual (ficaram de fora): ${dropped.join("; ")}`,
    );
  }
  return completeCampaignRelease(playableAreas.map(tidyArea), rewards);
}

const tidyArea = (a) =>
  compact({
    ...a,
    town: a.town || undefined,
    waypoint: a.waypoint || undefined,
  });

async function main() {
  const pob = arg("pob");
  const repoe = arg("repoe");
  if (!pob || !repoe) {
    throw new Error(
      "informe --pob <pasta do PathOfBuilding-PoE2> e --repoe <pasta do repoe-fork/poe2>",
    );
  }
  const source = {
    from: "Path of Building Community (PoE 2), licença MIT; dados do jogo © Grinding Gear Games",
    pobCommit: gitCommit(pob),
    generatedAt: new Date().toISOString(),
  };
  await mkdir(OUT, { recursive: true });

  const bases = await buildBases(pob);
  await writeFile(
    join(OUT, "bases.json"),
    JSON.stringify({ source, bases }) + "\n",
  );
  const uniques = await buildUniqueMods(pob);
  await writeFile(
    join(OUT, "unique-mods.json"),
    JSON.stringify({ source, uniques }) + "\n",
  );
  const gems = await buildGems(pob);
  await writeFile(
    join(OUT, "gems.json"),
    JSON.stringify({ source, gems }) + "\n",
  );
  const { areas, rewards } = await buildAreas(pob, repoe);
  await writeFile(
    join(OUT, "areas.json"),
    JSON.stringify({
      source: {
        ...source,
        repoeCommit: gitCommit(repoe),
        campaignReview: campaignSources,
      },
      areas,
      rewards,
    }) + "\n",
  );
  console.log(
    `${bases.length} bases, ${uniques.length} únicos, ${gems.length} gemas, ${areas.length} áreas e ${rewards.length} recompensas em ${OUT}`,
  );
}

// Importado por um teste, não gera nada.
if (process.argv[1] === fileURLToPath(import.meta.url))
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
