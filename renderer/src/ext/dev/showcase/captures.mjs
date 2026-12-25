// @ts-check
/**
 * Diz quais capturas do site envelheceram. Cada imagem tem em `site-captures.json` os arquivos que a desenham
 * e a impressão digital deles no dia da captura; mudou o desenho ou o dado, a imagem precisa ser refeita.
 *
 *   node renderer/src/ext/dev/showcase/captures.mjs check             lista as velhas (sai com erro se houver)
 *   node renderer/src/ext/dev/showcase/captures.mjs mark <imagem>...  depois de refazer, ou de abrir a tela e
 *                                                                     ver que ela continua igual
 *
 * De um `.vue` contam o template e o estilo: mexer só no script quase nunca muda a foto. Texto trocado nos
 * arquivos de idioma não é visto aqui.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { REPO } from "../game-data/patch/files.mjs";

/** @typedef {{ sources: string[], takenAt: string, print: string }} Capture */
/** @typedef {{ shared: string[], images: Record<string, Capture> }} Captures */

const FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "site-captures.json",
);
const RENDERER = "renderer/";

/** O que aparece na foto. */
export function visiblePart(
  /** @type {string} */ file,
  /** @type {string} */ text,
) {
  const clean = text.replace(/\r\n/g, "\n");
  return file.endsWith(".vue")
    ? clean.replace(/<script\b[\s\S]*?<\/script>/g, "")
    : clean;
}

/** @returns {Captures} */
export const readCaptures = () => JSON.parse(fs.readFileSync(FILE, "utf8"));

/** @type {string[] | undefined} */
let tracked;
/** Uma chamada ao Git só: no Windows cada uma custa caro. */
function trackedFiles() {
  tracked ??= spawnSync("git", ["ls-files", "-z", "--", RENDERER], {
    cwd: REPO,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .stdout.split("\0")
    .filter((file) => file && !/\.test\.ts$/.test(file));
  return tracked;
}

/** Os arquivos versionados de cada caminho, em ordem; caminho que não existe mais é erro. */
export function filesOf(/** @type {string[]} */ sources) {
  return sources.flatMap((source) => {
    const at = RENDERER + source;
    const files = trackedFiles().filter(
      (file) => file === at || file.startsWith(`${at}/`),
    );
    if (!files.length) throw new Error(`${source} não existe mais`);
    return files.sort();
  });
}

export function printOf(/** @type {string[]} */ sources) {
  const hash = createHash("sha256");
  for (const file of filesOf(sources))
    hash
      .update(`${file}\n`)
      .update(
        visiblePart(file, fs.readFileSync(path.join(REPO, file), "utf8")),
      );
  return hash.digest("hex").slice(0, 16);
}

/** As imagens cuja tela mudou desde a captura. */
export function staleCaptures(captures = readCaptures()) {
  return Object.entries(captures.images)
    .filter(
      ([, { sources, print }]) =>
        printOf([...captures.shared, ...sources]) !== print,
    )
    .map(([image]) => image);
}

function mark(/** @type {string[]} */ images) {
  const captures = readCaptures();
  if (!images.length) throw new Error("Diga quais imagens.");
  for (const image of images) {
    const capture = captures.images[image];
    if (!capture)
      throw new Error(
        `Não conheço ${image}. São: ${Object.keys(captures.images).join(", ")}`,
      );
    capture.print = printOf([...captures.shared, ...capture.sources]);
    capture.takenAt = new Date().toISOString().slice(0, 10);
  }
  fs.writeFileSync(FILE, `${JSON.stringify(captures, null, 2)}\n`);
  console.log(`Em dia: ${images.join(", ")}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [command, ...images] = process.argv.slice(2);
  if (command === "mark") mark(images);
  else if (command === "check") {
    const stale = staleCaptures();
    console.log(
      stale.length
        ? `Refazer no site: ${stale.join(", ")}.`
        : "Capturas do site em dia.",
    );
    process.exitCode = stale.length ? 1 : 0;
  } else throw new Error("Use: check ou mark <imagem>...");
}
