// @ts-check
/** Caminhos e leitura de arquivo que os passos da atualização dividem. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCRIPTS = path.resolve(HERE, "..");
export const RENDERER = path.resolve(HERE, "../../../../..");
export const REPO = path.resolve(RENDERER, "..");
export const EXT_DATA = path.join(RENDERER, "public/ext-data");
/** O relatório e o que ainda não foi fechado; fora do git. */
export const WORK = path.join(RENDERER, ".patch");
export const REPORT = path.join(WORK, "relatorio.md");
/** Só existe quando os dados novos têm algo que o app não sabe ler. */
export const BREAKS = path.join(WORK, "quebra.md");
export const PENDING = path.join(WORK, "pendente.json");

/** @returns {any} */
export const readJson = (/** @type {string} */ file) =>
  JSON.parse(fs.readFileSync(file, "utf8"));

/** Como o arquivo está no último commit; `null` se ainda não existia. */
export function committed(/** @type {string} */ file) {
  const relative = path.relative(REPO, file).replace(/\\/g, "/");
  const git = spawnSync("git", ["show", `HEAD:${relative}`], {
    cwd: REPO,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return git.status === 0 ? git.stdout : null;
}

/** Todos os JSONs de ext-data, com `/` e em ordem. */
export function dataFiles(root = EXT_DATA) {
  return fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((file) => file.replace(/\\/g, "/"))
    .filter((file) => file.endsWith(".json"))
    .sort();
}
