import { existsSync, readFileSync } from "fs";
import * as path from "path";

export interface ResolveEnv {
  platform: NodeJS.Platform;
  env: NodeJS.ProcessEnv;
  exists: (file: string) => boolean;
  readText: (file: string) => string;
}

const realEnv: ResolveEnv = {
  platform: process.platform,
  env: process.env,
  exists: existsSync,
  readText: (file) => readFileSync(file, "utf8"),
};

/** O script que um atalho `.cmd` do npm chama: `"%dp0%\node_modules\...\cli.js"`. */
const NPM_SHIM_SCRIPT = /"%~?dp0%?\\([^"]+?\.(?:js|cjs|mjs))"/i;

function pathDirs(env: NodeJS.ProcessEnv): string[] {
  const value = env.PATH ?? env.Path ?? "";
  return value.split(";").filter(Boolean);
}

function pathExts(env: NodeJS.ProcessEnv): string[] {
  return (env.PATHEXT ?? ".COM;.EXE;.BAT;.CMD")
    .split(";")
    .filter(Boolean)
    .map((part) => part.toLowerCase());
}

/** Primeiro arquivo que o Windows rodaria para `name` (PATH x PATHEXT). */
function findOnPath(name: string, sys: ResolveEnv): string | undefined {
  const hasDir = /[\\/]/.test(name);
  const dirs = hasDir ? [""] : pathDirs(sys.env);
  const exts = path.win32.extname(name) ? [""] : pathExts(sys.env);

  for (const dir of dirs) {
    for (const ext of exts) {
      const file = hasDir ? name + ext : path.win32.join(dir, name + ext);

      if (sys.exists(file)) {
        return file;
      }
    }
  }

  return undefined;
}

/**
 * O app roda o comando da IA sem shell (sem expansão nem encadeamento). No Windows,
 * CLIs instaladas pelo npm (codex, claude, gemini) são atalhos `.cmd`, que só rodam
 * com shell; aqui o atalho vira `node <script> ...args`, o que ele mesmo faria.
 * Executável de verdade ou outro sistema: volta como veio.
 */
export function resolveCommand(
  command: string,
  args: string[],
  sys: ResolveEnv = realEnv,
): { command: string; args: string[] } {
  if (sys.platform !== "win32") {
    return { command, args };
  }

  const file = findOnPath(command, sys);

  if (!file) {
    return { command, args };
  }

  const ext = path.win32.extname(file).toLowerCase();

  if (ext !== ".cmd" && ext !== ".bat") {
    return { command: file, args };
  }

  let text: string;

  try {
    text = sys.readText(file);
  } catch {
    return { command, args };
  }

  const script = NPM_SHIM_SCRIPT.exec(text)?.[1];

  if (!script) {
    return { command, args };
  }

  const dir = path.win32.dirname(file);
  const localNode = path.win32.join(dir, "node.exe");
  const node = sys.exists(localNode) ? localNode : findOnPath("node.exe", sys);

  if (!node) {
    return { command, args };
  }

  return { command: node, args: [path.win32.join(dir, script), ...args] };
}
