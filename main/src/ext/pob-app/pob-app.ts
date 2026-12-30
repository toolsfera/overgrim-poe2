import { execFile, spawn } from "child_process";
import type { Dirent } from "fs";
import fs from "fs/promises";
import path from "path";
import { allowNextToFront, bringToFront } from "./front-window";
import { searchPobExe } from "../build-files/detect-pob";
import type { PobAppResponse } from "../../../../ipc/ext/pob-app";

/** Nome da pasta do instalador oficial (dentro de %APPDATA% ou %LOCALAPPDATA%\Programs). */
const INSTALL_DIR = "Path of Building Community (PoE2)";
const DEFAULT_EXE = "Path of Building-PoE2.exe";

function isPobExe(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith("path of building") && lower.endsWith(".exe");
}

async function exeIn(dir: string): Promise<string | null> {
  let entries: Dirent[];

  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }

  const exe = entries.find(
    (entry) =>
      entry.isFile() &&
      isPobExe(entry.name) &&
      entry.name.toLowerCase() !== "update.exe",
  );
  return exe ? path.join(dir, exe.name) : null;
}

/**
 * Executável do PoB para PoE2: o instalado (o mais comum), o de uma versão portátil ao lado da
 * pasta de builds configurada e, por último, uma busca curta nas pastas comuns.
 */
export async function findPobExe(opts: {
  appData?: string;
  localAppData?: string;
  pobFolder?: string;
  /** Trocada nos testes, para não ler o disco de verdade. */
  search?: () => Promise<string | null>;
}): Promise<string | null> {
  const dirs = [
    opts.appData && path.join(opts.appData, INSTALL_DIR),
    opts.localAppData && path.join(opts.localAppData, "Programs", INSTALL_DIR),
    opts.pobFolder && path.dirname(path.resolve(opts.pobFolder)),
  ].filter((folder): folder is string => Boolean(folder));

  for (const dir of dirs) {
    const exe = await exeIn(dir);

    if (exe) {
      return exe;
    }
  }

  return await (opts.search ?? searchPobExe)();
}

/** Saída CSV do `tasklist` filtrado pelo nome: tem linha com o nome se está aberto. */
export function tasklistHasImage(output: string, image: string): boolean {
  const needle = `"${image.toLowerCase()}"`;
  return output
    .toLowerCase()
    .split(/\r?\n/)
    .some((line) => line.startsWith(needle));
}

/** Os processos da mesma saída: o segundo campo de cada linha com o nome. */
export function tasklistPids(output: string, image: string): number[] {
  const needle = `"${image.toLowerCase()}","`;
  return output
    .split(/\r?\n/)
    .filter((line) => line.toLowerCase().startsWith(needle))
    .map((line) => Number.parseInt(line.slice(needle.length), 10))
    .filter((pid) => pid > 0);
}

async function run(file: string, args: string[]): Promise<string> {
  return await new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true }, (error, stdout) => {
      if (error) {
        reject(error);
      } else {
        resolve(stdout);
      }
    });
  });
}

async function listProcesses(image: string): Promise<string> {
  return await run("tasklist", [
    "/FI",
    `IMAGENAME eq ${image}`,
    "/FO",
    "CSV",
    "/NH",
  ]);
}

export interface PobAppOptions {
  appData?: string;
  localAppData?: string;
  pobFolder?: string;
  search?: () => Promise<string | null>;
}

export async function pobAppStatus(
  opts: PobAppOptions,
): Promise<PobAppResponse> {
  if (process.platform !== "win32") {
    return { ok: false, error: "unsupported" };
  }

  const exe = await findPobExe(opts);

  try {
    const image = exe ? path.basename(exe) : DEFAULT_EXE;
    const running = tasklistHasImage(await listProcesses(image), image);
    return { ok: true, exe, running };
  } catch (error) {
    return { ok: false, error: "failed", detail: (error as Error).message };
  }
}

/**
 * Abre o PoB fora do app (o processo não morre junto com o overlay). Já aberto, traz a janela
 * dele para a frente do jogo.
 */
export async function openPobApp(opts: PobAppOptions): Promise<PobAppResponse> {
  const status = await pobAppStatus(opts);

  if (!status.ok) {
    return status;
  }

  if (status.running) {
    const image = status.exe ? path.basename(status.exe) : DEFAULT_EXE;
    await bringToFront(tasklistPids(await listProcesses(image), image));
    return status;
  }

  if (!status.exe) {
    return { ok: false, error: "not-found" };
  }

  try {
    await allowNextToFront();
    const child = spawn(status.exe, [], {
      cwd: path.dirname(status.exe),
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    return { ok: true, exe: status.exe, running: true };
  } catch (error) {
    return { ok: false, error: "failed", detail: (error as Error).message };
  }
}

/**
 * Fecha como o X da janela (sem `/F`): o PoB ainda pergunta se há alterações não salvas.
 */
export async function closePobApp(
  opts: PobAppOptions,
): Promise<PobAppResponse> {
  const status = await pobAppStatus(opts);

  if (!status.ok || !status.running) {
    return status;
  }

  const image = status.exe ? path.basename(status.exe) : DEFAULT_EXE;

  try {
    await run("taskkill", ["/IM", image]);
  } catch (error) {
    return { ok: false, error: "failed", detail: (error as Error).message };
  }

  return { ok: true, exe: status.exe, running: false };
}
