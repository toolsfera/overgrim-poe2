// @ts-check
/** O `ext-data/manifest.json`: o que o app compara para saber se há dados novos e se vieram inteiros. */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
// O Node lê o .ts direto; o TypeScript do renderer não aceita a extensão no import.
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as gameData from "../../../../../../ipc/ext/game-data.ts";
import { dataFiles, EXT_DATA, readJson } from "./files.mjs";

/** @typedef {import("../../../../../../ipc/ext/game-data").GameDataManifest} Manifest */

const { GAME_DATA_SCHEMA, isGameDataFile, MANIFEST_FILE, readManifest } =
  gameData;
const FILE = path.join(EXT_DATA, MANIFEST_FILE);
/** Refeito a cada release com os preços do dia; é só reserva para quando não há internet. */
const SKIP = /^uniques\//;

/** @returns {Manifest} */
export function currentManifest() {
  const manifest = readManifest(readJson(FILE));
  if (!manifest) throw new Error("manifest.json inválido");
  return manifest;
}

export function hashFiles(root = EXT_DATA) {
  /** @type {Manifest["files"]} */
  const files = {};
  for (const file of dataFiles(root)) {
    if (SKIP.test(file) || !isGameDataFile(file)) continue;
    const text = fs
      .readFileSync(path.join(root, file), "utf8")
      .replace(/\r\n/g, "\n");
    files[file] = {
      sha256: createHash("sha256").update(text).digest("hex"),
      size: Buffer.byteLength(text),
    };
  }
  return files;
}

/** A data só anda quando algo mudou: rodar duas vezes não faz o app baixar de novo. */
export function nextManifest(
  /** @type {Manifest | null} */ previous,
  /** @type {Pick<Manifest, "game" | "export" | "changes" | "files">} */ next,
  now = new Date(),
) {
  const content = (/** @type {any} */ m) =>
    JSON.stringify([m.game, m.export, m.changes, m.files]);
  return /** @type {Manifest} */ ({
    schema: GAME_DATA_SCHEMA,
    game: next.game,
    export: next.export,
    builtAt:
      previous && content(previous) === content(next)
        ? previous.builtAt
        : now.toISOString(),
    changes: next.changes,
    files: next.files,
  });
}

export function writeManifest(
  /** @type {Partial<Pick<Manifest, "game" | "export" | "changes">>} */ change = {},
) {
  const previous = fs.existsSync(FILE) ? readManifest(readJson(FILE)) : null;
  const manifest = nextManifest(previous, {
    game: change.game ?? previous?.game ?? "",
    export: change.export ?? previous?.export ?? "",
    changes: change.changes ?? previous?.changes ?? [],
    files: hashFiles(),
  });
  if (!readManifest(manifest))
    throw new Error("o manifesto novo não passa na leitura do app");
  // Igual ao que está lá não regrava: o git do Windows mostraria um arquivo mudado sem mudança.
  const text = `${JSON.stringify(manifest, null, 1)}\n`;
  if (
    !previous ||
    fs.readFileSync(FILE, "utf8").replace(/\r\n/g, "\n") !== text
  )
    fs.writeFileSync(FILE, text);
  return manifest;
}
