/**
 * Contrato das rotas de arquivos de build (renderer ↔ main).
 * `pob`: XMLs do Path of Building. `plan`: `.build.json` do build planner do jogo.
 */
export type BuildFileKind = "pob" | "plan";

export const BUILD_FILES_ROUTE = "/ext-api/build-files";
export const BUILD_FILE_READ_ROUTE = "/ext-api/build-files/read";
/** POST: manda um arquivo do PoB para a lixeira do sistema (dá para restaurar de lá). */
export const BUILD_FILE_TRASH_ROUTE = "/ext-api/build-files/trash";

export interface BuildFileEntry {
  /** Caminho relativo à pasta, com `/`. É o que se passa para a rota de leitura. */
  file: string;
  /** Data de modificação, em ms desde a época. */
  modifiedMs: number;
}

export type BuildFilesError =
  | { kind: "folder-not-found"; folder: string }
  | { kind: "invalid-file" }
  | { kind: "too-large" }
  | { kind: "read-failed"; detail: string }
  | { kind: "trash-failed"; detail: string };

export type BuildFilesListResponse =
  | { ok: true; folder: string; files: BuildFileEntry[] }
  | { ok: false; error: BuildFilesError };

export type BuildFileTrashResponse =
  { ok: true } | { ok: false; error: BuildFilesError };

export type BuildFileReadResponse =
  { ok: true; contents: string } | { ok: false; error: BuildFilesError };
