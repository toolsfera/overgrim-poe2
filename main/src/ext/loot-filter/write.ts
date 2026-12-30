import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import {
  isValidFilterName,
  LOOT_FILTER_MAX_BYTES,
  LOOT_FILTER_SOUND_FILE,
  LOOT_FILTER_SOUND_FOLDER,
} from "../../../../ipc/ext/loot-filter";

export class LootFilterWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LootFilterWriteError";
  }
}

type WriteFileFn = (
  file: string,
  data: string,
  encoding: "utf8",
) => Promise<void>;

/** Pasta de filtros do PoE2 em Documentos. */
export function lootFilterFolder(documentsDir: string): string {
  return path.join(documentsDir, "My Games", "Path of Exile 2");
}

const BLOCKED_CODES = new Set(["ENOENT", "EPERM", "EACCES", "EBADF"]);

/**
 * Grava o filtro na pasta do PoE2 em Documentos; devolve o caminho completo.
 *
 * Com o "Acesso controlado a pastas" do Windows ligado, gravar em Documentos falha com
 * ENOENT, EPERM ou EBADF mesmo com a pasta existindo. Nesse caso o erro é `blocked`, para a tela
 * explicar como liberar o app (o addon não mexe nessa proteção).
 */
export async function writeLootFilter(
  documentsDir: string,
  name: unknown,
  content: unknown,
  write: WriteFileFn = writeFile,
): Promise<string> {
  if (!isValidFilterName(name)) {
    throw new LootFilterWriteError("invalid-name");
  }

  if (
    typeof content !== "string" ||
    Buffer.byteLength(content, "utf8") > LOOT_FILTER_MAX_BYTES
  ) {
    throw new LootFilterWriteError("invalid-content");
  }

  const folder = lootFilterFolder(documentsDir);
  await mkdir(folder, { recursive: true });
  const fullPath = path.join(folder, `${name}.filter`);

  try {
    await write(fullPath, content, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "";

    if (BLOCKED_CODES.has(code) && (await isFolder(folder))) {
      throw new LootFilterWriteError("blocked");
    }

    throw error;
  }

  return fullPath;
}

async function isFolder(folder: string): Promise<boolean> {
  try {
    return (await stat(folder)).isDirectory();
  } catch {
    return false;
  }
}

/** O filtro cita os sons próprios do app? */
export function usesCustomSounds(content: string): boolean {
  return content.includes(`CustomAlertSound "${LOOT_FILTER_SOUND_FOLDER}/`);
}

async function firstFolder(candidates: string[]): Promise<string | null> {
  for (const dir of candidates) {
    if (await isFolder(dir)) {
      return dir;
    }
  }

  return null;
}

/** Mesmo conteúdo? O tamanho não basta: MP3 de mesma duração têm tamanho igual. */
async function sameFile(
  firstPath: string,
  secondPath: string,
): Promise<boolean> {
  try {
    const [left, right] = await Promise.all([
      readFile(firstPath),
      readFile(secondPath),
    ]);
    return left.equals(right);
  } catch {
    return false;
  }
}

/**
 * Copia os sons próprios (`ec-NN.mp3`, `top-*.mp3`) para `Overgrim/`, ao lado do
 * `.filter`. Só copia o que falta ou mudou; devolve quantos copiou.
 */
export async function syncLootFilterSounds(
  documentsDir: string,
  soundDirs: string[],
  copy: (from: string, to: string) => Promise<void> = copyFile,
): Promise<number> {
  const source = await firstFolder(soundDirs);

  if (!source) {
    return 0;
  }

  const target = path.join(
    lootFilterFolder(documentsDir),
    LOOT_FILTER_SOUND_FOLDER,
  );
  await mkdir(target, { recursive: true });
  let copied = 0;

  for (const name of await readdir(source)) {
    if (!LOOT_FILTER_SOUND_FILE.test(name)) {
      continue;
    }

    const from = path.join(source, name);
    const to = path.join(target, name);

    if (await sameFile(from, to)) {
      continue;
    }

    await copy(from, to);
    copied++;
  }

  return copied;
}
