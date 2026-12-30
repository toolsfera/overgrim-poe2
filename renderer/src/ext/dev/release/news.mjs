// @ts-check
/**
 * Conta ao site o que mudou, para a página de atualizações. Quem roda: `.github/workflows/site-news.yml`.
 *
 *   node renderer/src/ext/dev/release/news.mjs app <data da publicação> [--dry]
 *   node renderer/src/ext/dev/release/news.mjs data [--dry]
 *   node renderer/src/ext/dev/release/news.mjs preview <data> [--released] [--dry]
 *   node renderer/src/ext/dev/release/news.mjs check <ramo base>
 *
 * `app` lê `news/<versão>.json`; `data` lê as mudanças do `manifest.json`; `preview` conta o que já está na
 * `main` e ainda não saiu (ADR 0069 do site). `check` roda no pull request e recusa mudança que o jogador vê sem
 * novidade escrita. O que sai é um envelope:
 *
 *   { schema, sentAt, checksum, signature, payload }
 *
 * `payload` é o conteúdo já em texto, e `checksum` é o SHA-256 dele: o mesmo conteúdo tem sempre o mesmo
 * hash, e reenviar não duplica. O checksum não prova quem mandou; isso é a `signature`, com o segredo que
 * só o GitHub e o site têm. O contrato está na ADR 0065 do site.
 */
import { execFileSync } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as brand from "../../../../../ipc/ext/brand.ts";
import { REPO } from "../game-data/patch/files.mjs";
import { currentManifest } from "../game-data/patch/manifest.mjs";

/** @typedef {{ pt: string, en: string }} Text */
/** @typedef {{ type: string } & Text} Change */
/** @typedef {{ id: string, kind: "app" | "data", version: string, publishedAt: string, title: Text | null, changes: Change[], preview?: true }} News */

export const NEWS_SCHEMA = 1;
/** Os mesmos limites do site: errar aqui é mais fácil de ver que lá. */
export const NEWS_LIMITS = { changes: 40, title: 80, text: 140 };
const TYPES = ["added", "changed", "fixed", "removed"];
const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), "news");
const NEXT = path.join(FOLDER, "next.json");

const isText = (/** @type {any} */ text, /** @type {number} */ limit) =>
  ["pt", "en"].every(
    (lang) =>
      typeof text?.[lang] === "string" &&
      text[lang].trim() &&
      text[lang].length <= limit,
  );

/** @returns {{ title: Text, changes: Change[] }} */
export function readNews(/** @type {any} */ json) {
  if (!isText(json?.title, NEWS_LIMITS.title))
    throw new Error(`title: em pt e en, até ${NEWS_LIMITS.title} letras`);
  const { changes } = json;
  if (!Array.isArray(changes) || !changes.length)
    throw new Error("changes: pelo menos uma mudança");
  if (changes.length > NEWS_LIMITS.changes)
    throw new Error(`changes: até ${NEWS_LIMITS.changes}, só o principal`);
  for (const [i, change] of changes.entries()) {
    if (!TYPES.includes(change?.type))
      throw new Error(`changes[${i}].type: ${TYPES.join(", ")}`);
    if (!isText(change, NEWS_LIMITS.text))
      throw new Error(
        `changes[${i}]: em pt e en, até ${NEWS_LIMITS.text} letras`,
      );
  }
  return json;
}

const seconds = (/** @type {string} */ date) =>
  `${new Date(date).toISOString().slice(0, 19)}Z`;

/** @returns {News} */
export function appNews(
  /** @type {string} */ version,
  /** @type {string} */ publishedAt,
  /** @type {any} */ json,
) {
  const { title, changes } = readNews(json);
  return {
    id: `app-${version}`,
    kind: "app",
    version,
    publishedAt: seconds(publishedAt),
    title,
    changes,
  };
}

/**
 * `null` quando ninguém escreveu o que mudou: não há o que contar.
 * @returns {News | null}
 */
export function dataNews(
  /** @type {Pick<import("../../../../../ipc/ext/game-data").GameDataManifest, "game" | "export" | "builtAt" | "changes">} */ manifest,
) {
  if (!manifest.changes.length) return null;
  return {
    id: `data-${manifest.export}`,
    kind: "data",
    version: manifest.game,
    publishedAt: seconds(manifest.builtAt),
    title: null,
    changes: manifest.changes.map(({ pt, en }) => ({
      type: "changed",
      pt,
      en,
    })),
  };
}

/**
 * O que já está na `main` e ainda não saiu, numa entrada só. Versão que nunca foi publicada entra junto:
 * para quem lê, ela também é novidade. `null` quando não há nada a contar.
 * @returns {News | null}
 */
export function previewNews(
  /** @type {{ version: string, released: boolean, date: string }} */ {
    version,
    released,
    date,
  },
  /** @type {any} */ current,
  /** @type {any} */ next,
) {
  const files = [
    ...(released || !current ? [] : [current]),
    ...(next ? [next] : []),
  ];
  if (!files.length) return null;
  return {
    id: "app-next",
    kind: "app",
    version,
    publishedAt: seconds(date),
    title: files[0].title,
    changes: files
      .flatMap((file) => readNews(file).changes)
      .slice(0, NEWS_LIMITS.changes),
    preview: true,
  };
}

/** O que o jogador vê muda nestes caminhos; teste e ferramenta de desenvolvimento, não. */
const VISIBLE = /^(renderer\/src|main\/src|ipc)\//;
const HIDDEN = /\.test\.ts$|^renderer\/src\/ext\/dev\//;
const NOTHING_NEW = /^Novidade: nenhuma\s*$/im;

/** O pull request muda o que o jogador vê e não conta em `news/`. */
export function missingNews(
  /** @type {readonly string[]} */ files,
  /** @type {string} */ messages,
) {
  const told = files.some((file) =>
    file.startsWith("renderer/src/ext/dev/release/news/"),
  );
  if (told || NOTHING_NEW.test(messages)) return false;
  return files.some((file) => VISIBLE.test(file) && !HIDDEN.test(file));
}

export function seal(
  /** @type {News} */ news,
  /** @type {string} */ secret,
  now = new Date(),
) {
  const payload = JSON.stringify(news);
  const checksum = createHash("sha256").update(payload).digest("hex");
  const sentAt = Math.floor(now.getTime() / 1000);
  const signature = createHmac("sha256", secret)
    .update(`${NEWS_SCHEMA}.${sentAt}.${checksum}`)
    .digest("hex");
  return { schema: NEWS_SCHEMA, sentAt, checksum, signature, payload };
}

/** Fecha as novidades da versão que está saindo. */
export function closeNews(/** @type {string} */ version) {
  if (!fs.existsSync(NEXT))
    throw new Error(
      `Falta ${path.relative(REPO, NEXT)}: o que o site vai contar da ${version}.`,
    );
  readNews(JSON.parse(fs.readFileSync(NEXT, "utf8")));
  return () => fs.renameSync(NEXT, path.join(FOLDER, `${version}.json`));
}

/** Recusa o pull request que esqueceu a novidade. */
function check(/** @type {string} */ base) {
  const git = (/** @type {string[]} */ ...args) =>
    execFileSync("git", args, { cwd: REPO, encoding: "utf8" });
  const files = git("diff", "--name-only", `${base}...HEAD`);
  const messages = git("log", "--format=%B", `${base}..HEAD`);
  if (missingNews(files.split("\n").filter(Boolean), messages))
    throw new Error(
      "Falta contar a novidade em renderer/src/ext/dev/release/news/next.json (pt e en). " +
        'Se o jogador não percebe a mudança, escreva "Novidade: nenhuma" numa linha do commit.',
    );
  console.log("Novidades em dia.");
}

const readJson = (/** @type {string} */ file) =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;

async function main() {
  const [kind, ...rest] = process.argv.slice(2);
  const dry = rest.includes("--dry");
  const date = rest.find((arg) => !arg.startsWith("--"));
  /** @type {News | null} */
  let news;
  const { version } = readJson(path.join(REPO, "main/package.json"));
  const current = readJson(path.join(FOLDER, `${version}.json`));
  if (kind === "check") return check(date ?? "origin/main");
  if (kind === "data") news = dataNews(currentManifest());
  else if (kind === "app" || kind === "preview") {
    if (!date) throw new Error("Diga a data.");
    const released = rest.includes("--released");
    news =
      kind === "app"
        ? appNews(version, date, current)
        : previewNews({ version, released, date }, current, readJson(NEXT));
  } else throw new Error("Use: app, data, preview ou check");

  if (!news) return console.log("Nenhuma mudança escrita: nada a contar.");
  if (dry) return console.log(JSON.stringify(news, null, 2));
  const secret = process.env.NEWS_SECRET;
  if (!secret) return console.log("Sem NEWS_SECRET: nada foi enviado.");
  const url =
    process.env.NEWS_URL || `${brand.APP_SITE_URL}/api/project/changelog`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(seal(news, secret)),
    // Um POST redirecionado perde o conteúdo.
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  const answer = (await response.text()).slice(0, 300);
  if (!response.ok)
    throw new Error(`O site respondeu ${response.status}: ${answer}`);
  console.log(`${news.id}: ${answer}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  main().catch((e) => {
    console.error(/** @type {Error} */ (e).message);
    process.exitCode = 1;
  });
