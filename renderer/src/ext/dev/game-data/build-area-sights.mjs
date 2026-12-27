// @ts-check
/**
 * O que há em cada área da campanha: chefe, baú, monstro raro e os outros ícones que o próprio
 * jogo mostra no mapa-múndi, com o nome e a dica de cada um em inglês e português. O RePoE só traz
 * o id do chefe; os ícones e os textos saem das páginas de área do poe2db (dados do jogo
 * © Grinding Gear Games).
 *
 * Uma página por área e idioma, uma de cada vez. `--cache` guarda as páginas: rodar de novo só
 * baixa o que falta (a cada patch, use uma pasta vazia).
 *
 *   node src/ext/dev/game-data/build-area-sights.mjs --cache <pasta>
 */
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const DATA = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../public/ext-data/reference",
);
const cacheArg = process.argv.indexOf("--cache");
const cache = cacheArg > 0 ? process.argv[cacheArg + 1] : undefined;
if (!cache) throw new Error("falta --cache <pasta>");
fs.mkdirSync(cache, { recursive: true });

/** @typedef {{ marker: string, name: string, hint: string, reward: boolean }} Marker */
/** @typedef {{ id: string, name: string, town?: boolean }} Area */
/** @typedef {{ area: string, quest: string }} Reward */

/** @type {{ areas: Area[], rewards: Reward[] }} */
const campaign = JSON.parse(
  fs.readFileSync(path.join(DATA, "areas.json"), "utf8"),
);

const plain = (/** @type {string} */ html) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** A página da área no idioma, do cache ou do site; `undefined` quando o site não tem. */
async function page(/** @type {Area} */ area, /** @type {"us" | "pt"} */ lang) {
  const file = path.join(String(cache), `${area.id}.${lang}.html`);
  if (fs.existsSync(file)) {
    const html = fs.readFileSync(file, "utf8");
    if (html.includes('class="card-header"')) return html;
  }
  const slug = encodeURIComponent(
    area.name.replace(/['’]/g, "").replace(/ /g, "_"),
  );
  await sleep(700);
  const response = await fetch(`https://poe2db.tw/${lang}/${slug}`);
  if (!response.ok) return undefined;
  const html = await response.text();
  fs.writeFileSync(file, html);
  return html;
}

/** Os ícones da área. Cada um vem em par: o de antes e o de depois de feito ("…Done"). */
function markers(/** @type {string} */ html) {
  const start = html.indexOf(">Objectives /");
  if (start < 0) return [];
  const end = html.indexOf('<h5 class="card-header">', start);
  const block = html.slice(start, end < 0 ? undefined : end);
  /** @type {Marker[]} */
  const all = [];
  for (const cell of block.split('<div class="col">').slice(1)) {
    const icon = /WorldMap\/(?:\w+\/)?(\w+)\.webp"/.exec(cell);
    const name = /<div class="flex-grow-1 ms-2"><div>(.*?)<\/div>/s.exec(cell);
    const hint = /<div class="flavourText">(.*?)<\/div>/s.exec(cell);
    if (!icon || !name) continue;
    const text = hint ? plain(hint[1]) : "";
    all.push({
      marker: icon[1],
      name: plain(name[1]),
      hint: text.includes("[DNT]") ? "" : text.replace(/^\.\.\.\s*/, ""),
      reward: /\{.+\}/.test(text),
    });
  }
  /** @type {Marker[]} */
  const out = [];
  for (const m of all) {
    const same = out.find((o) => m.marker.startsWith(o.marker));
    if (same && (/Done$|Active$/.test(m.marker) || m.name === same.name)) {
      same.reward ||= m.reward;
    } else if (m.reward && out.length && /Potion/.test(m.marker)) {
      out[out.length - 1].reward = true;
    } else {
      out.push(m);
    }
  }
  return out;
}

/** O tipo do ícone (`SightKind` em core/reference/area-sights.ts). */
function kindOf(/** @type {string} */ marker) {
  if (/Boss/.test(marker)) return "boss";
  if (/Chest|ContentBag/.test(marker)) return "chest";
  if (/RareMonster/.test(marker)) return "rare";
  if (/UnaLute|Letter|LightningShrine|SnakePotion|Altar/.test(marker))
    return "gift";
  if (/Rune|Runstone/.test(marker)) return "rune";
  if (/Camp/.test(marker)) return "camp";
  if (/Ritual/.test(marker)) return "ritual";
  if (/Essence/.test(marker)) return "crystal";
  return "unknown";
}

const words = (/** @type {string} */ s) =>
  s
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length > 3);

const PT = "Portuguese/";
/** Um arquivo do RePoE publicado na web, guardado no cache. */
async function repoe(/** @type {string} */ lang, /** @type {string} */ name) {
  const file = path.join(String(cache), `${name}.${lang ? "pt" : "us"}.json`);
  if (!fs.existsSync(file)) {
    const url = `https://repoe-fork.github.io/poe2/${lang}${name}.min.json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    fs.writeFileSync(file, await response.text());
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/**
 * As falas de morte de cada chefe, pelo nome em inglês. O RePoE dá nome a cada fala
 * ("BalbalaDeath"); ficam de fora as de quando o jogador morre, as que falam da morte de outro
 * chefe, as de fim de fase e a da Balbala, que vira aliada em vez de morrer.
 */
const LAST_WORDS = /Death|Defeat/;
const NOT_LAST =
  /Player|Respawn|Slain|_P\d_|_Mech|DoryaniPastDefeated|BalbalaDeath/;
/**
 * Quem o log chama por outro nome que não o do mapa (conferido num log de verdade ou nas falas).
 * @type {Record<string, string[]>}
 */
const SPEAKERS = {
  "Blackjaw, the Remnant": ["Blackjaw", "Bocarra Negra"],
  "Rashida, the Punisher": [
    "Rashida, the Beast Driver",
    "Rashida, o Condutor de Feras",
  ],
  "Yseld, the Burning Sister": [
    "Yseld, the Raging Pyre",
    "Yseld, a Pira Ardente",
  ],
};
/** @typedef {{ text?: string, npcs?: { name: string }[] }} Speech */
/** @type {Map<string, Set<string>>} */
const lastWords = new Map();
{
  /** @type {Record<string, Speech>[]} */
  const [en, pt] = await Promise.all([repoe("", "audio"), repoe(PT, "audio")]);
  // O mesmo que `plainSpeech` em core/reference/boss-fights.ts.
  const speech = (/** @type {string | undefined} */ text) =>
    (text ?? "")
      .replace(/<<[^>]*>>|<[^>]*>/g, "")
      .replace(/[{}]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  for (const [id, { text, npcs }] of Object.entries(en)) {
    if (!LAST_WORDS.test(id) || NOT_LAST.test(id)) continue;
    for (const { name } of npcs ?? []) {
      const lines = lastWords.get(name) ?? new Set();
      for (const line of [speech(text), speech(pt[id]?.text)])
        if (line) lines.add(line);
      if (lines.size) lastWords.set(name, lines);
    }
  }
}

/** @typedef {{ name: string, act: number, area_level: number }} WorldArea */
/** @type {Record<string, WorldArea>[]} */
const [world, worldPt] = await Promise.all([
  repoe("", "world_areas"),
  repoe(PT, "world_areas"),
]);

/** @type {Record<string, unknown>} */
const areas = {};
/** @type {string[]} */
const notes = [];
for (const area of campaign.areas) {
  if (area.town) {
    const pt = worldPt[area.id]?.name || area.name;
    areas[area.id] = { name: { en: area.name, pt }, sights: [] };
    continue;
  }
  const [us, pt] = [await page(area, "us"), await page(area, "pt")];
  if (!us || !pt) {
    notes.push(`${area.id} ${area.name}: sem página`);
    continue;
  }
  const en = markers(us);
  const local = markers(pt);
  if (en.length !== local.length) {
    notes.push(`${area.id} ${area.name}: ícones diferentes em pt e en`);
    continue;
  }
  const rewards = campaign.rewards.filter((r) => r.area === area.id);
  /** @type {Map<Marker, Reward>} */
  const linked = new Map();
  for (const reward of rewards) {
    const free = en.filter((m) => !linked.has(m));
    const byName = free.find((m) =>
      words(reward.quest).some((w) => words(m.name).includes(w)),
    );
    const only = free.filter((m) => m.reward);
    const hit = byName ?? (only.length === 1 ? only[0] : undefined);
    if (hit) linked.set(hit, reward);
    else notes.push(`${area.id} ${area.name}: sem ícone para ${reward.quest}`);
  }
  const title = /<title>([^<]*)/.exec(pt)?.[1] ?? "";
  areas[area.id] = {
    name: {
      en: area.name,
      pt: plain(title)
        .replace(/ - PoE2DB.*$/, "")
        .replace(/_/g, " "),
    },
    sights: en.map((m, i) => {
      const reward = linked.get(m);
      return {
        kind: kindOf(m.marker),
        name: { en: m.name, pt: local[i].name },
        ...(m.hint && local[i].hint
          ? { hint: { en: m.hint, pt: local[i].hint } }
          : {}),
        ...(reward ? { reward: `${reward.area}:${reward.quest}` } : {}),
        ...(SPEAKERS[m.name] ? { speakers: SPEAKERS[m.name] } : {}),
        ...(lastWords.has(m.name)
          ? { lastWords: [...(lastWords.get(m.name) ?? [])] }
          : {}),
      };
    }),
  };
}
// As batalhas da liga (ids "Conquerors_…") são áreas próprias no mapa-múndi. As do endgame
// (ato 10 em diante) ficam de fora.
/** @type {Map<string, { alias?: string[] }>} */
const battles = new Map();
for (const [id, { name, act, area_level: level }] of Object.entries(world)) {
  if (!id.startsWith("Conquerors_") || act > 6 || !name) continue;
  const known = battles.get(`${act}:${name}`);
  if (known) {
    known.alias = [...(known.alias ?? []), id];
    continue;
  }
  const local = { en: name, pt: worldPt[id]?.name || name };
  const [us, pt] = [
    await page({ id, name }, "us"),
    await page({ id, name }, "pt"),
  ];
  const bosses = (/** @type {string | undefined} */ html) =>
    [
      ...(
        /<td>Boss<\/td><td>(.*?)<\/td>/s.exec(html ?? "")?.[1] ?? ""
      ).matchAll(/<a [^>]*>(.*?)<\/a>/g),
    ].map((m) => plain(m[1]));
  const [en, ptBosses] = [bosses(us), bosses(pt)];
  const entry = {
    name: local,
    act,
    level,
    sights: [
      {
        kind: "battle",
        name: local,
        ...(en.length && ptBosses.length
          ? {
              hint: {
                en: `Led by ${en.join(" and ")}`,
                pt: `Sob o comando de ${ptBosses.join(" e ")}`,
              },
            }
          : {}),
      },
    ],
  };
  battles.set(`${act}:${name}`, entry);
  areas[id] = entry;
}

fs.writeFileSync(
  path.join(DATA, "area-sights.json"),
  `${JSON.stringify(
    {
      source: {
        from: "poe2db (páginas de área); dados do jogo © Grinding Gear Games",
        generatedAt: new Date().toISOString(),
      },
      areas,
    },
    null,
    1,
  )}\n`,
);
console.log(`${Object.keys(areas).length} áreas`);
for (const note of notes) console.log(note);
