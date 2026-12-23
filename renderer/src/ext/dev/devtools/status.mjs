// @ts-check
/**
 * A situação do projeto num JSON: versões, o que pede ação e o que está em andamento.
 * Quem lê: a aba Desenvolvedor (Configurações).
 *
 *   node src/ext/dev/devtools/status.mjs            escreve o JSON na saída
 *   node src/ext/dev/devtools/status.mjs --fresh    sem usar o que foi buscado há pouco
 *   node src/ext/dev/devtools/status.mjs --public   sem a parte `local` nem as specs, para publicar
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as brand from "../../../../../ipc/ext/brand.ts";
import { PENDING, REPO, REPORT, WORK } from "../game-data/patch/files.mjs";
import { currentManifest } from "../game-data/patch/manifest.mjs";
import { latest, upstreamVersions } from "../game-data/patch/sources.mjs";
import { byUrgency } from "./status-view.mjs";

/** Muda só quando quem lê o formato antigo deixaria de entender. */
export const STATUS_SCHEMA = 1;
const CACHE = path.join(WORK, "situacao.json");
export const CACHE_MS = 30 * 60 * 1000;
const REPORT_LIMIT = 40_000;

/**
 * @typedef {import("./status-view.mjs").Notice} Notice
 * @typedef {import("./status-view.mjs").Spec} Spec
 * @typedef {import("./status-view.mjs").Git} Git
 * @typedef {import("./status-view.mjs").Report} Report
 * @typedef {import("./status-view.mjs").Status} Status
 * @typedef {{ game: string; export: string }} GameVersion
 * @typedef {{ ours: string; latest: string; missing: string[] }} Upstream
 */
/**
 * @template T
 * @typedef {{ value: T } | { error: string }} Asked
 */
/**
 * @typedef {{ latest: Asked<GameVersion>; upstream: Asked<Upstream>; published: Asked<string | null> }} Online
 * @typedef {{ data: GameVersion; online: Online; checkedAt: number; specs: Spec[]; git: Git; report: Report | null }} Facts
 */

const plural = (
  /** @type {number} */ n,
  /** @type {string} */ one,
  /** @type {string} */ many,
) => `${n} ${n === 1 ? one : many}`;

/** @returns {Status} */
export function buildStatus(
  /** @type {Facts} */ { data, online, checkedAt, specs, git, report },
  now = Date.now(),
) {
  /** @type {Notice[]} */
  const notices = [];
  /** @type {Notice[]} */
  const local = [];
  const { latest: game, upstream, published } = online;

  const outdated = "value" in game && game.value.export !== data.export;
  if (outdated)
    notices.push({
      id: "patch",
      level: "urgent",
      title: `Saiu a ${game.value.game} e os dados do app são da ${data.game}.`,
      text: "Refaça os dados e reveja os textos de Endgame e Mecânicas da liga.",
      ask: "/atualizar-patch",
    });

  const missing = "value" in upstream ? upstream.value.missing : [];
  if ("value" in upstream && missing.length)
    notices.push({
      id: "upstream",
      level: "attention",
      title: `O Exiled Exchange 2 está ${plural(missing.length, "versão", "versões")} à frente.`,
      text: "Item novo pode aparecer sem nome ou não ser reconhecido no preço até juntar.",
      ask: `Junte ao nosso app ${missing.length === 1 ? `a versão ${missing[0]}` : `as versões ${missing.join(", ")}`} do Exiled Exchange 2 (o nosso saiu da ${upstream.value.ours}). Antes de juntar, diga o que mudou em cada uma. Mantenha os ganchos [ext], rode os testes e não faça push.`,
    });

  if ("value" in published && published.value === null)
    notices.push({
      id: "publish",
      level: "attention",
      title: "Quem instalou o app não recebe dados novos.",
      text: "O endereço dos dados não responde: o repositório está privado ou o Addon Data ainda não rodou no GitHub.",
    });

  const failed = [game, upstream, published].filter((ask) => "error" in ask);
  if (failed.length)
    notices.push({
      id: "offline",
      level: "info",
      title: "Parte da conferência não respondeu.",
      text: failed.map((ask) => /** @type {any} */ (ask).error).join(" · "),
    });

  if (report?.pending)
    local.push({
      id: "review",
      level: "urgent",
      title: "Há uma atualização de patch aberta.",
      text: "Os dados já foram refeitos. Falta rever o relatório e fechar a versão.",
      ask: "/atualizar-patch",
    });
  if (git.unpushed)
    local.push({
      id: "unpushed",
      level: git.unpushed >= 10 ? "attention" : "info",
      title: `${plural(git.unpushed, "commit só existe", "commits só existem")} neste computador.`,
      text: `Estão na ${git.branch}, sem push.`,
    });
  if (git.uncommitted)
    local.push({
      id: "uncommitted",
      level: "info",
      title: `${plural(git.uncommitted, "arquivo mudado", "arquivos mudados")} sem commit.`,
      text: `Estão na ${git.branch}.`,
    });

  return {
    schema: STATUS_SCHEMA,
    collectedAt: new Date(now).toISOString(),
    checkedAt: new Date(checkedAt).toISOString(),
    versions: [
      {
        id: "data",
        label: "Dados do app",
        ours: data.game,
        latest: "value" in game ? game.value.game : null,
        state: "error" in game ? "unknown" : outdated ? "behind" : "current",
      },
      {
        id: "upstream",
        label: "Exiled Exchange 2",
        ours: "value" in upstream ? upstream.value.ours : null,
        latest: "value" in upstream ? upstream.value.latest : null,
        state:
          "error" in upstream
            ? "unknown"
            : missing.length
              ? "behind"
              : "current",
        note: missing.length ? `${missing.length} atrás` : undefined,
      },
    ],
    notices: byUrgency(notices),
    specs,
    local: { notices: byUrgency(local), git, report },
  };
}

/** A versão dos dados publicada para quem instalou; `null` quando não há nada lá. */
async function publishedData() {
  const response = await fetch(`${brand.GAME_DATA_URL}/manifest.json`, {
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Dados publicados: ${response.status}`);
  return String((await response.json()).game);
}

/** @returns {Promise<any>} */
const asked = (/** @type {() => Promise<unknown>} */ load) =>
  load().then(
    (value) => ({ value }),
    (/** @type {Error} */ e) => ({ error: e.message }),
  );

/** @returns {Promise<Online>} */
async function askOnline() {
  const [game, upstream, published] = await Promise.all(
    [latest, upstreamVersions, publishedData].map(asked),
  );
  return { latest: game, upstream, published };
}

/**
 * O que veio da internet vale por meia hora, porque o GitHub limita os pedidos sem conta. Se alguma
 * fonte falhou, nada é guardado e a próxima vez tenta de novo.
 */
export async function cachedOnline(
  /** @type {{ file?: string; fresh?: boolean; now?: number; ask?: () => Promise<Online> }} */ {
    file = CACHE,
    fresh = false,
    now = Date.now(),
    ask = askOnline,
  } = {},
) {
  /** @type {string} */
  const source = brand.GAME_DATA_URL;
  if (!fresh)
    try {
      const saved = JSON.parse(fs.readFileSync(file, "utf8"));
      const age = now - saved.checkedAt;
      if (saved.source === source && age >= 0 && age < CACHE_MS)
        return {
          online: /** @type {Online} */ (saved.online),
          checkedAt: /** @type {number} */ (saved.checkedAt),
        };
    } catch {
      // Sem arquivo, ou de um formato antigo: busca.
    }
  const online = await ask();
  if (Object.values(online).every((answer) => "value" in answer)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ source, checkedAt: now, online }));
  }
  return { online, checkedAt: now };
}

/** Uma spec é uma pasta com `spec.md`; o título dela é a primeira linha. */
export function readSpecs(root = path.join(REPO, ".specs/features")) {
  return /** @type {const} */ (["doing", "backlog"]).flatMap((stage) => {
    const folder = path.join(root, stage);
    if (!fs.existsSync(folder)) return [];
    return fs
      .readdirSync(folder)
      .filter((id) => fs.existsSync(path.join(folder, id, "spec.md")))
      .map((id) => {
        const text = fs.readFileSync(path.join(folder, id, "spec.md"), "utf8");
        return { id, stage, title: /^#\s+(.+)$/m.exec(text)?.[1].trim() ?? id };
      });
  });
}

const git = (/** @type {string[]} */ ...args) => {
  const run = spawnSync("git", args, { cwd: REPO, encoding: "utf8" });
  return run.status === 0 ? run.stdout.trim() : null;
};

/** @returns {Git} */
function readGit() {
  const unpushed = git("rev-list", "--count", "HEAD", "--not", "--remotes");
  return {
    branch: git("branch", "--show-current") || "sem branch",
    unpushed: unpushed === null ? null : Number(unpushed),
    uncommitted: (git("status", "--porcelain") ?? "")
      .split("\n")
      .filter(Boolean).length,
  };
}

/** @returns {Report | null} */
function readReport() {
  if (!fs.existsSync(REPORT)) return null;
  return {
    updatedAt: fs.statSync(REPORT).mtime.toISOString(),
    pending: fs.existsSync(PENDING),
    text: fs.readFileSync(REPORT, "utf8").slice(0, REPORT_LIMIT),
  };
}

/** O que vai para a branch `status`: as specs são planos internos, mesmo quando existem no disco. */
export function publicStatus(/** @type {Record<string, unknown>} */ status) {
  return { ...status, specs: [] };
}

async function main() {
  const args = process.argv.slice(2);
  const { game, export: exported } = currentManifest();
  const { online, checkedAt } = await cachedOnline({
    fresh: args.includes("--fresh"),
  });
  const { local, ...rest } = buildStatus({
    data: { game, export: exported },
    online,
    checkedAt,
    specs: readSpecs(),
    git: readGit(),
    report: readReport(),
  });
  console.log(
    JSON.stringify(
      args.includes("--public") ? publicStatus(rest) : { ...rest, local },
      null,
      2,
    ),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
