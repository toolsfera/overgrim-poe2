import type { Dirent } from "fs";
import fs from "fs/promises";
import os from "os";
import path from "path";

/** Profundidade e volume da busca: o bastante para `Desktop/Jogos/POE2/PoB`, sem varrer o disco. */
const MAX_DEPTH = 4;
const MAX_DIRS = 4000;
const SKIP_DIRS = new Set(["node_modules", "$recycle.bin", "windows"]);

/** Executável do PoB para PoE2 (instalado ou portátil) e de forks com o mesmo prefixo. */
function isPobExe(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith("path of building") && lower.endsWith(".exe");
}

/** O do PoE2, e não o PoB do primeiro jogo: "PoE2" no nome do arquivo ou da pasta. */
function isPoe2Exe(dir: string, name: string): boolean {
  return isPobExe(name) && /poe ?2/i.test(`${path.basename(dir)} ${name}`);
}

type Match = (dir: string, entries: Dirent[]) => string | null;

const buildsBesideExe: Match = (dir, entries) => {
  const hasExe = entries.some(
    (entry) => entry.isFile() && isPobExe(entry.name),
  );
  const builds = entries.find(
    (entry) => entry.isDirectory() && entry.name.toLowerCase() === "builds",
  );
  return hasExe && builds ? path.join(dir, builds.name) : null;
};

const poe2Exe: Match = (dir, entries) => {
  const exe = entries.find(
    (entry) => entry.isFile() && isPoe2Exe(dir, entry.name),
  );
  return exe ? path.join(dir, exe.name) : null;
};

/** Pasta `Builds` ao lado de um executável do PoB, procurando nas pastas comuns do usuário. */
async function searchPortablePob(
  roots: string[],
  match: Match,
): Promise<string | null> {
  const budget = { dirs: 0 };

  for (const root of roots) {
    const found = await searchDir(root, 0, budget, match);

    if (found) {
      return found;
    }
  }

  return null;
}

async function searchDir(
  dir: string,
  depth: number,
  budget: { dirs: number },
  match: Match,
): Promise<string | null> {
  if (budget.dirs++ >= MAX_DIRS) {
    return null;
  }

  let entries: Dirent[];

  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }

  const hit = match(dir, entries);

  if (hit) {
    return hit;
  }

  if (depth >= MAX_DEPTH) {
    return null;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const name = entry.name.toLowerCase();

    if (name.startsWith(".") || SKIP_DIRS.has(name)) {
      continue;
    }

    const found = await searchDir(
      path.join(dir, entry.name),
      depth + 1,
      budget,
      match,
    );

    if (found) {
      return found;
    }
  }

  return null;
}

async function isDirectory(folder: string): Promise<boolean> {
  try {
    return (await fs.stat(folder)).isDirectory();
  } catch {
    return false;
  }
}

function commonRoots(documentsDir: string): string[] {
  const home = os.homedir();
  return [
    path.join(home, "Desktop"),
    documentsDir,
    path.join(home, "Downloads"),
    process.env.APPDATA,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs"),
  ].filter((folder): folder is string => Boolean(folder));
}

let cachedExe: { exe: string | null; at: number } | null = null;
/** Quem acabou de extrair o PoB clica em "Já instalei" logo em seguida. */
const EXE_RETRY_AFTER_MS = 10_000;

/** O PoB do PoE2 fora da pasta do instalador: portátil, ou instalado em outro lugar. */
export async function searchPobExe(
  roots: string[] = [
    ...commonRoots(path.join(os.homedir(), "Documents")),
    ...[process.env.ProgramFiles, process.env["ProgramFiles(x86)"]].filter(
      (folder): folder is string => Boolean(folder),
    ),
  ],
): Promise<string | null> {
  if (cachedExe?.exe && (await isFile(cachedExe.exe))) {
    return cachedExe.exe;
  }

  if (cachedExe && Date.now() - cachedExe.at < EXE_RETRY_AFTER_MS) {
    return cachedExe.exe;
  }

  const exe = await searchPortablePob(roots, poe2Exe);
  cachedExe = { exe, at: Date.now() };
  return exe;
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await fs.stat(file)).isFile();
  } catch {
    return false;
  }
}

let cached: { folder: string; at: number } | null = null;
/** Sem resultado, tenta de novo depois disso (o usuário pode ter instalado o PoB). */
const RETRY_AFTER_MS = 60_000;

/**
 * Pasta de builds do PoB quando o usuário não configurou nenhuma: a padrão em Documentos
 * se existir; senão, a de uma instalação portátil encontrada nas pastas comuns.
 * Devolve a padrão quando nada é achado, para a mensagem de erro apontar o lugar esperado.
 */
export async function detectPobBuildsFolder(
  documentsDir: string,
): Promise<string> {
  const standard = path.join(documentsDir, "Path of Building (PoE2)", "Builds");

  if (await isDirectory(standard)) {
    return standard;
  }

  if (cached && (await isDirectory(cached.folder))) {
    return cached.folder;
  }

  if (cached?.folder === standard && Date.now() - cached.at < RETRY_AFTER_MS) {
    return standard;
  }

  const found = await searchPortablePob(
    commonRoots(documentsDir),
    buildsBesideExe,
  );
  cached = { folder: found ?? standard, at: Date.now() };
  return cached.folder;
}
