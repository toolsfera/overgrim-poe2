// Gera os dados de crafting do addon. Rodar de novo a cada patch do jogo.
//
// Do Path of Building do PoE 2 (MIT; dados do jogo © Grinding Gear Games):
//   public/ext-data/crafting/mod-tiers.json  tiers de cada mod por tipo de peça
//   public/ext-data/crafting/essences.json   o que cada essência adiciona em cada peça
//   public/ext-data/crafting/augments.json   o que cada runa, núcleo de alma e ídolo dá em cada peça
// Do RePoE do PoE 2 (exportação dos arquivos do jogo; dados © Grinding Gear Games):
//   public/ext-data/crafting/omens.json      o que cada presságio faz
//
// Atalho que faz tudo abaixo: bash src/ext/dev/game-data/update-game-data.sh
//
// Uso (na pasta renderer), com cópias dos dois repositórios:
//   git clone --depth 1 --filter=blob:none --sparse \
//     https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2 /tmp/pob2
//   git -C /tmp/pob2 sparse-checkout set src/Data/Bases
//   git -C /tmp/pob2 checkout HEAD -- src/Data/ModItem.lua src/Data/ModItemExclusive.lua src/Data/Essence.lua \
//     src/Data/ModRunes.lua
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/repoe-fork/poe2 /tmp/repoe2
//   git -C /tmp/repoe2 sparse-checkout set --no-cone /data/base_items.json
//   node src/ext/dev/game-data/build-crafting-data.mjs --pob /tmp/pob2 --repoe /tmp/repoe2
// Qualquer um dos dois pode ser omitido para gerar só a sua parte.
//
// A tradução dos presságios fica em omens.pt.json, feita à mão: o script avisa
// quais textos mudaram no patch e precisam de tradução nova.

import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readAssignments, readLuaTable } from "./lua-table.mjs";
import { augmentSlotsOf, baseTypeOf } from "./pob-names.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, "../../../../public/ext-data/crafting");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

/** Faixas de valor do texto do mod: "(5-8)" vira [5, 8]; número solto vira [n, n]. */
export function textRanges(text) {
  const out = [];
  const re = /\((-?[\d.]+)-(-?[\d.]+)\)|(-?\d+(?:\.\d+)?)/g;
  for (const m of text.matchAll(re)) {
    if (m[1] !== undefined) out.push([Number(m[1]), Number(m[2])]);
    else out.push([Number(m[3]), Number(m[3])]);
  }
  return out;
}

function modTexts(mod) {
  return (mod.$list ?? []).filter((t) => typeof t === "string");
}

/** Média como o EE2 guarda stats de dois valores ("Adds # to #"): (a + b) / 2. */
function average(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Um item por stat de trade: o hash e a faixa do valor como o EE2 o lê
 * (o mínimo e o máximo do valor; em stats de dois números, a média deles).
 */
function modStats(mod, withValues = false) {
  return Object.entries(mod.tradeHashes ?? {}).map(([hash, lines]) => {
    const text = (lines.$list ?? lines).join(" ");
    const ranges = textRanges(text);
    const stat = { hash: Number(hash) };
    if (ranges.length) {
      stat.min = average(ranges.map((r) => r[0]));
      stat.max = average(ranges.map((r) => r[1]));
    }
    // Para mostrar o texto traduzido: cada número do texto e se ele leva "+".
    if (withValues) {
      stat.values = ranges;
      if (text.trim().startsWith("+")) stat.plus = true;
    }
    return stat;
  });
}

async function readLua(dir, file) {
  const source = await readFile(join(dir, "src/Data", file), "utf8");
  return readLuaTable(source).value;
}

const GRADE = [
  ["Lesser ", "lesser"],
  ["Greater ", "greater"],
  ["Perfect ", "perfect"],
];

function essenceGrade(name) {
  for (const [prefix, grade] of GRADE) {
    if (name.startsWith(prefix)) return grade;
  }
  return "normal";
}

/** "[Abyssalify|Desecration]" vira "Desecration"; "[Shrine]" vira "Shrine". */
export function cleanGameText(text) {
  return text
    .replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2")
    .replace(/\[([^\]]+)\]/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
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

/** Presságios do RePoE: nome, nível de drop e a descrição do jogo em inglês. */
async function buildOmens(repoe) {
  const items = JSON.parse(
    await readFile(join(repoe, "data/base_items.json"), "utf8"),
  );
  const omens = Object.entries(items)
    .filter(([, item]) => item.item_class === "Omen")
    .filter(([, item]) => item.release_state === "released")
    .map(([id, item]) => ({
      id: id.split("/").pop(),
      name: item.name,
      dropLevel: item.drop_level ?? 1,
      text: cleanGameText(item.properties?.description ?? ""),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const source = {
    from: "RePoE PoE 2 (repoe-fork/poe2); dados do jogo © Grinding Gear Games",
    repoeCommit: gitCommit(repoe),
    generatedAt: new Date().toISOString(),
  };
  await mkdir(OUT, { recursive: true });
  await writeFile(
    join(OUT, "omens.json"),
    JSON.stringify({ source, omens }, null, 1) + "\n",
  );
  console.log(`${omens.length} presságios em ${OUT}`);

  // Avisa o que falta traduzir: texto novo ou mudado no patch.
  let pt = {};
  try {
    pt = JSON.parse(await readFile(join(OUT, "omens.pt.json"), "utf8"));
  } catch {
    // Sem arquivo de tradução: tudo aparece em inglês.
  }
  const stale = omens.filter((o) => o.text && pt.omens?.[o.id]?.en !== o.text);
  for (const o of stale) {
    console.warn(`tradução pendente: ${o.id} (${o.name}): ${o.text}`);
  }
}

/**
 * Runas, núcleos de alma, ídolos e afins: por tipo de peça, as linhas do efeito
 * (em inglês, como no PoB) e as do efeito vinculado. A tradução sai na hora, dos
 * dados do EE2, pelo texto em inglês.
 */
function buildAugments(runes) {
  const augments = [];
  for (const [name, bySlot] of Object.entries(runes)) {
    const first = Object.values(bySlot)[0] ?? {};
    augments.push({
      name,
      type: first.type ?? "Rune",
      level: first.levelReq ?? 0,
      limit: first.limit ?? null,
      limitId: first.limitId ?? null,
      bound: Boolean(first.isSocketBound),
      slots: augmentSlotsOf(bySlot).map(([slot, effect]) => ({
        slot,
        lines: (effect.$list ?? []).map(cleanGameText),
        bonded: (effect.bonded?.$list ?? []).map(cleanGameText),
      })),
    });
  }
  return augments;
}

async function main() {
  const pob = arg("pob");
  const repoe = arg("repoe");
  if (!pob && !repoe) {
    throw new Error(
      "informe --pob <pasta do PathOfBuilding-PoE2> e/ou --repoe <pasta do repoe-fork/poe2>",
    );
  }
  if (repoe) await buildOmens(repoe);
  if (!pob) return;

  const items = await readLua(pob, "ModItem.lua");
  const exclusive = await readLua(pob, "ModItemExclusive.lua");
  const essences = await readLua(pob, "Essence.lua");
  const augments = buildAugments(await readLua(pob, "ModRunes.lua"));

  // Tiers: só prefixos e sufixos que rolam em alguma peça (peso > 0).
  const mods = [];
  for (const [id, mod] of Object.entries(items)) {
    if (mod.type !== "Prefix" && mod.type !== "Suffix") continue;
    const weightKey = mod.weightKey ?? [];
    const weightVal = mod.weightVal ?? [];
    if (!weightVal.some((w) => w > 0)) continue;
    const stats = modStats(mod);
    if (!stats.length) continue;
    mods.push({
      id,
      gen: mod.type.toLowerCase(),
      group: mod.group,
      level: mod.level ?? 1,
      stats,
      text: modTexts(mod).join(" / "),
      weightKey,
      weightVal,
    });
  }

  // Bases: nome em inglês → tipo e tags (as tags decidem quais mods rolam).
  const bases = {};
  const basesDir = join(pob, "src/Data/Bases");
  for (const file of await readdir(basesDir)) {
    if (!file.endsWith(".lua")) continue;
    const source = await readFile(join(basesDir, file), "utf8");
    for (const base of Object.values(readAssignments(source, 'itemBases["'))) {
      if (!base?.name || !base.tags) continue;
      bases[base.name] = {
        type: baseTypeOf(base).type,
        tags: Object.keys(base.tags).filter((t) => base.tags[t]),
      };
    }
  }

  // Essências: por classe de item, o mod que entra.
  const essenceList = [];
  for (const [id, essence] of Object.entries(essences)) {
    const byMod = new Map();
    for (const [itemClass, modId] of Object.entries(essence.mods ?? {})) {
      const list = byMod.get(modId) ?? [];
      list.push(itemClass);
      byMod.set(modId, list);
    }
    // A do Abismo não lista classes: marca qualquer equipamento ("*").
    if (!byMod.size && essence.type === "Abyss" && items.EssenceAbyssPrefix) {
      byMod.set("EssenceAbyssPrefix", ["*"]);
    }
    const effects = [];
    for (const [modId, classes] of byMod) {
      const mod = items[modId] ?? exclusive[modId];
      const text = mod ? modTexts(mod).join(" / ") : "";
      effects.push({
        mod: modId,
        classes,
        gen: mod?.type ? mod.type.toLowerCase() : undefined,
        stats: mod ? modStats(mod, true) : [],
        text,
      });
    }
    essenceList.push({
      id: id.split("/").pop(),
      name: essence.name,
      type: essence.type,
      grade: essenceGrade(essence.name),
      level: essence.tierLevel ?? 1,
      effects,
    });
  }

  const source = {
    from: "Path of Building Community (PoE 2), licença MIT; dados do jogo © Grinding Gear Games",
    pobCommit: gitCommit(pob),
    generatedAt: new Date().toISOString(),
  };
  await mkdir(OUT, { recursive: true });
  await writeFile(
    join(OUT, "mod-tiers.json"),
    JSON.stringify({ source, bases, mods }) + "\n",
  );
  await writeFile(
    join(OUT, "essences.json"),
    JSON.stringify({ source, essences: essenceList }) + "\n",
  );
  await writeFile(
    join(OUT, "augments.json"),
    JSON.stringify({ source, augments }) + "\n",
  );
  console.log(
    `${mods.length} mods, ${Object.keys(bases).length} bases, ${essenceList.length} essências, ${augments.length} runas e afins em ${OUT}`,
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
