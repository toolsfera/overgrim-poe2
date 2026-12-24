// Retrato do mercado de itens únicos do PoE 2 (poe.ninja), embutido no addon.
//
// Por que um script e não uma chamada no app: a documentação da API do poe.ninja
// pede que apps desktop não chamem os endpoints direto das máquinas dos usuários.
// O retrato é tirado aqui (dev ou CI, uma vez por release) e o app só lê o arquivo;
// em uso, o preço ao vivo vem do proxy do EE2, que já faz o cache.
//
// Regras da API seguidas: só endpoints de economia; pedidos em sequência, com
// pausa entre eles; User-Agent que identifica o app. O contato no User-Agent vem
// de NINJA_UA_CONTACT e é opcional: nenhum dado pessoal vai por padrão.
//
// Uso (na pasta renderer):
//   node src/ext/dev/market/fetch-unique-market.mjs [--league "Nome da liga"] [--out arquivo]

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT = resolve(
  HERE,
  "../../../../public/ext-data/uniques/market-snapshot.json",
);
const DEFAULT_LEAGUE = "Conquerors of Wraeclast";
const API = "https://poe.ninja/poe2/api/economy/stash/current/item/overview";
const TYPES = [
  "UniqueWeapons",
  "UniqueArmours",
  "UniqueAccessories",
  "UniqueFlasks",
  "UniqueCharms",
  "UniqueJewels",
  "UniqueSanctumRelics",
  "UniqueTablets",
];
const PAUSE_MS = 1500;

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function userAgent() {
  const contact = process.env.NINJA_UA_CONTACT?.trim();
  return contact ? `overgrim-snapshot/1 (${contact})` : "overgrim-snapshot/1";
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

async function fetchType(league, type) {
  const url = `${API}?league=${encodeURIComponent(league)}&type=${type}`;
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent(), "Accept": "application/json" },
  });
  if (!res.ok) throw new Error(`${type}: HTTP ${res.status}`);
  return res.json();
}

function trimLine(type, line) {
  const out = {
    name: line.name,
    base: line.baseType,
    type,
    divine: round(line.primaryValue ?? 0, 4),
    listings: line.listingCount ?? 0,
  };
  if (line.variant) out.variant = line.variant;
  if (line.corrupted) out.corrupted = true;
  if (line.levelRequired) out.level = line.levelRequired;
  const change = line.sparkLine?.totalChange;
  if (typeof change === "number") out.change7d = round(change, 1);
  return out;
}

async function main() {
  const league = arg("league", DEFAULT_LEAGUE);
  const out = arg("out", DEFAULT_OUT);
  const lines = [];
  let rates;
  for (const [i, type] of TYPES.entries()) {
    if (i > 0) await sleep(PAUSE_MS);
    const data = await fetchType(league, type);
    rates ??= data.core?.rates;
    for (const line of data.lines ?? []) lines.push(trimLine(type, line));
    console.log(`${type}: ${data.lines?.length ?? 0} linhas`);
  }
  if (!lines.length) throw new Error("nenhuma linha recebida");
  lines.sort((a, b) => b.divine - a.divine || a.name.localeCompare(b.name));
  const snapshot = {
    source: "poe.ninja",
    league,
    fetchedAt: new Date().toISOString(),
    currency: "divine",
    rates: rates ?? {},
    lines,
  };
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(snapshot) + "\n");
  console.log(`${lines.length} linhas em ${out}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
