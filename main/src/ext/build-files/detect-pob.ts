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

/** Pasta `Builds` ao lado de um executável do PoB, procurando nas pastas comuns do usuário. */
async function searchPortablePob(roots: string[]): Promise<string | null> {
  const budget = { dirs: 0 };
  for (const root of roots) {
    const found = await searchDir(root, 0, budget);
    if (found) return found;
  }
  return null;
}

async function searchDir(
  dir: string,
  depth: number,
  budget: { dirs: number },
): Promise<string | null> {
  if (budget.dirs++ >= MAX_DIRS) return null;
  let entries: Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }

  const hasExe = entries.some((e) => e.isFile() && isPobExe(e.name));
  const builds = entries.find(
    (e) => e.isDirectory() && e.name.toLowerCase() === "builds",
  );
  if (hasExe && builds) return path.join(dir, builds.name);

  if (depth >= MAX_DEPTH) return null;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const name = entry.name.toLowerCase();
    if (name.startsWith(".") || SKIP_DIRS.has(name)) continue;
    const found = await searchDir(
      path.join(dir, entry.name),
      depth + 1,
      budget,
    );
    if (found) return found;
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
  if (await isDirectory(standard)) return standard;

  if (cached && (await isDirectory(cached.folder))) return cached.folder;
  if (cached?.folder === standard && Date.now() - cached.at < RETRY_AFTER_MS)
    return standard;

  const home = os.homedir();
  const roots = [
    path.join(home, "Desktop"),
    documentsDir,
    path.join(home, "Downloads"),
    process.env.APPDATA,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs"),
  ].filter((r): r is string => Boolean(r));

  const found = await searchPortablePob(roots);
  cached = { folder: found ?? standard, at: Date.now() };
  return cached.folder;
}
