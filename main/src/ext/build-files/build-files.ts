import type { Dirent } from "fs";
import fs from "fs/promises";
import path from "path";
import type {
  BuildFileEntry,
  BuildFileKind,
  BuildFilesError,
} from "../../../../ipc/ext/build-files";
import type { BuildCheckerSettings } from "../../../../ipc/ext/addon-settings";

/** Até onde descer nas subpastas; as pastas de builds costumam ser rasas. */
const MAX_DEPTH = 3;
const MAX_FILES = 500;
const MAX_FILE_BYTES = 5_000_000;

/**
 * Extensões aceitas por tipo. O build planner do jogo salva `<nome>.build` (conteúdo JSON)
 * em `My Games/Path of Exile 2/BuildPlanner`; sites como o Maxroll exportam `.build.json`.
 */
const EXTENSIONS: Record<BuildFileKind, string[]> = {
  pob: [".xml"],
  plan: [".build", ".build.json"],
};

function hasExtension(name: string, kind: BuildFileKind): boolean {
  const lower = name.toLowerCase();
  return EXTENSIONS[kind].some((ext) => lower.endsWith(ext));
}

/**
 * Pasta de cada tipo: a configurada pelo usuário ou o padrão dentro de Documentos
 * (que o Electron já resolve para a pasta redirecionada pelo OneDrive).
 */
export function resolveBuildFolder(
  kind: BuildFileKind,
  settings: BuildCheckerSettings,
  documentsDir: string,
): string {
  const configured =
    kind === "pob" ? settings.pobFolder : settings.gameBuildPlansFolder;

  if (configured) {
    return path.resolve(configured);
  }

  return kind === "pob"
    ? path.join(documentsDir, "Path of Building (PoE2)", "Builds")
    : path.join(documentsDir, "My Games", "Path of Exile 2");
}

export type Outcome<T> =
  { ok: true; value: T } | { ok: false; error: BuildFilesError };

/** Arquivos do tipo na pasta e subpastas, do mais recente para o mais antigo. */
export async function listBuildFiles(
  folder: string,
  kind: BuildFileKind,
): Promise<Outcome<BuildFileEntry[]>> {
  try {
    if (!(await fs.stat(folder)).isDirectory()) {
      throw new Error("not a folder");
    }
  } catch {
    return { ok: false, error: { kind: "folder-not-found", folder } };
  }

  const files: BuildFileEntry[] = [];
  await walk(folder, "", 0, kind, files);
  files.sort((left, right) => right.modifiedMs - left.modifiedMs);
  return { ok: true, value: files };
}

async function walk(
  root: string,
  relative: string,
  depth: number,
  kind: BuildFileKind,
  out: BuildFileEntry[],
): Promise<void> {
  let entries: Dirent[];

  try {
    entries = await fs.readdir(path.join(root, relative), {
      withFileTypes: true,
    });
  } catch {
    return; // Subpasta sem permissão: segue com o resto.
  }

  for (const entry of entries) {
    if (out.length >= MAX_FILES) {
      return;
    }

    const rel = relative ? `${relative}/${entry.name}` : entry.name;

    if (entry.isDirectory() && depth < MAX_DEPTH) {
      await walk(root, rel, depth + 1, kind, out);
    } else if (entry.isFile() && hasExtension(entry.name, kind)) {
      try {
        const stat = await fs.stat(path.join(root, rel));
        out.push({ file: rel, modifiedMs: stat.mtimeMs });
      } catch {
        // Arquivo sumiu entre a listagem e o stat.
      }
    }
  }
}

/**
 * Lê um arquivo listado. O caminho relativo vem da requisição, então só é aceito se,
 * resolvido, continuar dentro da pasta e tiver a extensão do tipo.
 */
/**
 * Caminho real de `file` dentro de `folder`; `null` se a extensão não é do tipo, se não
 * existe ou se sai da pasta (um link simbólico dentro dela não pode apontar para fora).
 */
async function resolveInside(
  folder: string,
  kind: BuildFileKind,
  file: string,
): Promise<string | null> {
  if (!hasExtension(file, kind)) {
    return null;
  }

  try {
    const root = await fs.realpath(folder);
    const target = await fs.realpath(path.resolve(root, file));
    return target.startsWith(root + path.sep) ? target : null;
  } catch {
    return null;
  }
}

export async function readBuildFile(
  folder: string,
  kind: BuildFileKind,
  file: string,
): Promise<Outcome<string>> {
  const invalid = { ok: false, error: { kind: "invalid-file" } } as const;
  const target = await resolveInside(folder, kind, file);

  if (!target) {
    return invalid;
  }

  try {
    const stat = await fs.stat(target);

    if (!stat.isFile()) {
      return invalid;
    }

    if (stat.size > MAX_FILE_BYTES) {
      return { ok: false, error: { kind: "too-large" } };
    }

    return { ok: true, value: await fs.readFile(target, "utf8") };
  } catch (error) {
    return {
      ok: false,
      error: { kind: "read-failed", detail: (error as Error).message },
    };
  }
}

/** Manda um arquivo da pasta para a lixeira do sistema; nunca apaga de vez. */
export async function trashBuildFile(
  folder: string,
  kind: BuildFileKind,
  file: string,
  trash: (fullPath: string) => Promise<void>,
): Promise<Outcome<null>> {
  const target = await resolveInside(folder, kind, file);

  if (!target) {
    return { ok: false, error: { kind: "invalid-file" } };
  }

  try {
    if (!(await fs.stat(target)).isFile()) {
      return { ok: false, error: { kind: "invalid-file" } };
    }

    await trash(target);
    return { ok: true, value: null };
  } catch (error) {
    return {
      ok: false,
      error: { kind: "trash-failed", detail: (error as Error).message },
    };
  }
}
