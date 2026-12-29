// @ts-check
/**
 * Atualiza o app para um patch do jogo. O roteiro completo está em .claude/skills/atualizar-patch/ROTEIRO.md.
 * Rode da pasta renderer:
 *
 *   node src/ext/dev/game-data/patch.mjs check              saiu versão nova?
 *   node src/ext/dev/game-data/patch.mjs update [--slow]    refaz os dados e escreve .patch/relatorio.md
 *   node src/ext/dev/game-data/patch.mjs finish [--game 1.0.0d] [--change "pt | en"]... [--data-only]
 *   node src/ext/dev/game-data/patch.mjs vocabulary         aceita os nomes novos, depois de o app saber lê-los
 *   node src/ext/dev/game-data/patch.mjs manifest           refaz o manifesto depois de editar um JSON
 *   node src/ext/dev/game-data/patch.mjs scope [--diff x]   só arquivo de dados foi mexido? (aqui, ou num diff
 *                                                           ainda não aplicado)
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  BREAKS,
  committed,
  dataFiles,
  EXT_DATA,
  PENDING,
  readJson,
  REPO,
  REPORT,
  WORK,
} from "./patch/files.mjs";
import { currentManifest, writeManifest } from "./patch/manifest.mjs";
import { READING, steamNews } from "./patch/news.mjs";
import {
  compareFile,
  diffEntries,
  entriesOf,
  reviewList,
  writeReport,
} from "./patch/report.mjs";
import {
  fetchSnapshot,
  handWritten,
  readBasis,
  savedSnapshot,
  saveSnapshot,
} from "./patch/snapshot.mjs";
import { latest, upstream } from "./patch/sources.mjs";
import { runSteps } from "./patch/steps.mjs";
import { formatBreaks, saveVocabulary } from "./patch/vocabulary.mjs";

const [command, ...args] = process.argv.slice(2);
const has = (/** @type {string} */ name) => args.includes(name);
const all = (/** @type {string} */ name) =>
  args.flatMap((arg, i) => (arg === name && args[i + 1] ? [args[i + 1]] : []));

async function check() {
  const now = currentManifest();
  const next = await latest();
  const outdated = next.export !== now.export;
  console.log(
    outdated
      ? `Atrasado: dados da ${now.game} (${now.export}), jogo na ${next.game} (${next.export}).`
      : `Em dia: ${now.game} (${now.export}).`,
  );
  if (process.env.GITHUB_OUTPUT)
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `outdated=${outdated}\ngame=${next.game}\nexport=${next.export}\n`,
    );
}

async function update() {
  const from = currentManifest();
  const to = await latest();
  const bigPatch =
    from.export.split(".").slice(0, 3).join() !==
    to.export.split(".").slice(0, 3).join();
  console.log("Baixando as fontes e refazendo os dados (menos de 1 minuto)...");
  const since = readJson(
    path.join(EXT_DATA, "endgame/endgame.json"),
  ).reviewedAt;
  const [steps, snapshot, news, ee2] = await Promise.all([
    runSteps({ slow: bigPatch || has("--slow") }),
    fetchSnapshot(),
    steamNews(since).then(
      (items) => ({ items, error: "" }),
      (/** @type {Error} */ e) => ({ items: [], error: e.message }),
    ),
    upstream(),
  ]);
  const files = dataFiles()
    .filter((file) => /^(crafting|reference)\//.test(file))
    .flatMap((file) => {
      const old = committed(path.join(EXT_DATA, file));
      const compared = compareFile(
        file,
        old ? entriesOf(JSON.parse(old)) : new Map(),
        entriesOf(readJson(path.join(EXT_DATA, file))),
      );
      return Object.values(compared.diff).some((list) => list.length)
        ? [compared]
        : [];
    });
  const before = savedSnapshot();
  const label = (/** @type {typeof before} */ s) =>
    new Map(
      Object.entries(s.glossary).map(([id, t]) => [
        `${t.en || id} [${id}]`,
        t.text,
      ]),
    );
  const review = reviewList(
    before,
    snapshot,
    readBasis(),
    handWritten(),
    news.items
      .map((/** @type {any} */ n) => `${n.title}\n${n.text}`)
      .join("\n"),
  );
  fs.mkdirSync(WORK, { recursive: true });
  // Sem versão nova nem mudança não fica nada aberto, nem de uma rodada anterior já desfeita.
  const open =
    to.export !== from.export || files.length > 0 || review.length > 0;
  if (open) fs.writeFileSync(PENDING, JSON.stringify({ to, snapshot }));
  else fs.rmSync(PENDING, { force: true });
  const breaks = formatBreaks();
  if (breaks.length)
    fs.writeFileSync(BREAKS, breaks.map((line) => `- ${line}\n`).join(""));
  else fs.rmSync(BREAKS, { force: true });
  fs.writeFileSync(
    REPORT,
    writeReport({
      from,
      to,
      steps,
      files,
      review,
      breaks,
      terms: diffEntries(label(before), label(snapshot)),
      news: news.items,
      newsError: news.error,
      reading: READING,
      upstream: ee2,
    }),
  );
  writeManifest();
  const failed = steps.filter((step) => !step.ok).map((step) => step.id);
  console.log(
    [
      `${files.length} arquivo(s) de dados mudaram, ${review.length} texto(s) para rever.`,
      failed.length
        ? `Falharam: ${failed.join(", ")}.`
        : "Nenhum passo falhou.",
      ...(breaks.length
        ? ["ATENÇÃO: o app não sabe ler parte dos dados novos.", ...breaks]
        : []),
      `Relatório: ${path.relative(process.cwd(), REPORT)}`,
      open
        ? `Depois de rever: patch.mjs finish --game ${to.game}`
        : "Nada mudou: não há o que fechar.",
    ].join("\n"),
  );
}

function finish() {
  if (!fs.existsSync(PENDING))
    throw new Error("nada pendente: rode `patch.mjs update` antes");
  const { to, snapshot } = readJson(PENDING);
  const game = all("--game")[0] ?? to.game;
  const changes = all("--change").map((text) => {
    const [pt, en] = text.split("|").map((part) => part.trim());
    if (!pt || !en) throw new Error(`--change precisa de "pt | en": ${text}`);
    return { pt, en };
  });
  if (!has("--data-only")) {
    // Só quem reviu os textos muda a data deles e o retrato que serve de comparação.
    const today = new Date().toISOString().slice(0, 10);
    for (const file of [
      "endgame/endgame.json",
      "endgame/mechanics.json",
      "endgame/guide.json",
    ])
      stamp(file, { patch: game, reviewedAt: today }, 1);
    stamp("about/sources.json", { reviewedAt: today }, 2);
    saveSnapshot(snapshot);
  }
  const manifest = writeManifest({ game, export: to.export, changes });
  fs.rmSync(PENDING);
  console.log(`Dados fechados na ${manifest.game} (${manifest.export}).`);
}

function stamp(
  /** @type {string} */ file,
  /** @type {Record<string, string>} */ fields,
  /** @type {number} */ indent,
) {
  const full = path.join(EXT_DATA, file);
  const json = { ...readJson(full), ...fields };
  fs.writeFileSync(full, `${JSON.stringify(json, null, indent)}\n`);
}

/** O que a atualização automática pode mexer: dados e textos, nunca código. */
export const ALLOWED = [
  /^renderer\/public\/ext-data\/(?:[a-z0-9-]+\/)*[a-z0-9.-]+\.json$/,
  /^renderer\/src\/ext\/dev\/game-data\/patch\/(?:basis|snapshot)\.json$/,
  /^CHANGELOG\.md$/,
];

function scope() {
  const diff = all("--diff")[0];
  const git = spawnSync(
    "git",
    diff
      ? ["apply", "--numstat", "-z", path.resolve(diff)]
      : ["status", "--porcelain", "-z", "--untracked-files=all"],
    { cwd: REPO, encoding: "utf8" },
  );
  if (git.status !== 0) throw new Error(git.stderr);
  // Um link simbólico com nome de JSON apontaria para fora dos dados.
  if (
    diff &&
    /^(?:new file mode|new mode) (?!100644)/m.test(
      fs.readFileSync(diff, "utf8"),
    )
  )
    throw new Error("o diff cria algo que não é arquivo comum");
  const outside = git.stdout
    .split("\0")
    .filter(Boolean)
    .map((line) =>
      diff ? line.split("\t").slice(2).join("\t") : line.slice(3),
    )
    .filter((file) => !ALLOWED.some((rule) => rule.test(file)));
  if (outside.length)
    throw new Error(`fora do combinado:\n${outside.join("\n")}`);
  console.log("Só dados e textos foram mexidos.");
}

/** @type {Record<string, () => void | Promise<void>>} */
const COMMANDS = {
  check,
  update,
  finish,
  scope,
  vocabulary: () => {
    const breaks = formatBreaks();
    saveVocabulary();
    fs.rmSync(BREAKS, { force: true });
    console.log(breaks.length ? breaks.join("\n") : "Nada mudou.");
  },
  manifest: () => {
    const { game, export: exported } = writeManifest();
    console.log(`Manifesto refeito: ${game} (${exported}).`);
  },
};
const chosen = COMMANDS[command];
if (!chosen) {
  console.error(`Use: patch.mjs ${Object.keys(COMMANDS).join(" | ")}`);
  process.exit(2);
}
try {
  await chosen();
} catch (e) {
  console.error(/** @type {Error} */ (e).message);
  process.exit(1);
}
