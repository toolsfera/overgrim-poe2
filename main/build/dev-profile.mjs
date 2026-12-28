import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { cp, lstat, mkdir, mkdtemp } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const savedData = ["config.json", "tool-storage", "pob-import.json", "files"];
const listWindowsApp = [
  "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)",
  "$processes = @(Get-Process -Name Overgrim -ErrorAction SilentlyContinue | Select-Object Path)",
  "ConvertTo-Json -InputObject $processes -Compress",
].join("; ");

function installedProfile() {
  const home = homedir();
  switch (process.platform) {
    case "win32":
      return path.join(
        process.env.APPDATA ?? path.join(home, "AppData", "Roaming"),
        "Overgrim",
      );
    case "darwin":
      return path.join(home, "Library", "Application Support", "Overgrim");
    default:
      return path.join(
        process.env.XDG_CONFIG_HOME ?? path.join(home, ".config"),
        "Overgrim",
      );
  }
}

export function parseDevProfile(args) {
  if (args.length === 0) return undefined;
  const [mode, backup] = args;
  if (args.length === 1 && mode === "zero") return { mode };
  if (args.length === 1 && mode === "ongoing")
    return { mode, source: installedProfile() };
  if (args.length === 2 && mode === "upgrade" && backup?.trim()) {
    return { mode, source: path.resolve(backup) };
  }
  throw new Error(
    'Uso: npm run dev -- [zero | ongoing | upgrade "pasta do backup"]. Veja npm run dev -- --help.',
  );
}

async function installedProcesses() {
  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", listWindowsApp],
    { windowsHide: true },
  );
  return JSON.parse(stdout);
}

export async function closeInstalledApp() {
  if (process.platform !== "win32") {
    console.log(
      "[dev] Feche o Overgrim instalado antes de usar os atalhos no dev.",
    );
    return;
  }

  const processes = await installedProcesses();
  if (processes.length === 0) return;

  const paths = [...new Set(processes.map((running) => running.Path))];
  const [exe] = paths;
  if (exe && paths.length === 1) {
    const request = spawn(exe, ["--quit-for-dev"], {
      stdio: "ignore",
      windowsHide: true,
    });
    try {
      await once(request, "spawn");
      request.unref();
    } catch {
      // A saída manual continua disponível para versões antigas e apps elevados.
    }
  }

  console.log(
    "[dev] Aguardando o Overgrim instalado fechar. Se ainda estiver aberto, use Sair no ícone da bandeja.",
  );
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if ((await installedProcesses()).length === 0) return;
    await delay(750);
  }
  throw new Error(
    "O Overgrim instalado ainda está aberto. Use Sair na bandeja e rode o lançador de novo.",
  );
}

export async function validateDevSource(source) {
  const config = await lstat(
    path.join(source, "apt-data", "config.json"),
  ).catch((error) => {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    return null;
  });
  if (!config?.isFile()) {
    throw new Error(
      "Perfil sem apt-data/config.json. Selecione a pasta Overgrim que contém apt-data.",
    );
  }
}

export async function createDevProfile({ mode, source }, tempDir = tmpdir()) {
  if (source) await validateDevSource(source);
  const profile = await mkdtemp(path.join(tempDir, `Overgrim-dev-${mode}-`));
  if (!source) return profile;

  const sourceData = path.join(source, "apt-data");
  const destData = path.join(profile, "apt-data");
  await mkdir(destData);
  for (const name of savedData) {
    const from = path.join(sourceData, name);
    try {
      await cp(from, path.join(destData, name), {
        recursive: true,
        filter: async (entry) => !(await lstat(entry)).isSymbolicLink(),
      });
    } catch (error) {
      // A configuração é obrigatória. Os dados das ferramentas existem conforme o uso.
      if (name === "config.json" || error.code !== "ENOENT") throw error;
    }
  }
  return profile;
}
