// Modo desenvolvimento: um comando sobe a interface (Vite) e o Electron.
//
//   npm run dev [-- zero | -- upgrade "pasta do backup"]
//
// - Mudou algo em renderer/ -> a tela atualiza sozinha (hot reload).
// - Mudou algo em main/ ou ipc/ -> o Electron reinicia sozinho.
// - Ctrl+C fecha tudo.
//
// O comando direto, node dev.mjs, mantém o perfil persistente Overgrim Dev.
// Os três perfis de teste são isolados. Veja DEVELOPING.md para os atalhos.
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  closeInstalledApp,
  createDevProfile,
  parseDevProfile,
  validateDevSource,
} from "./main/build/dev-profile.mjs";

const args = process.argv.slice(2);
const viaNpm = args[0] === "--default-ongoing";
if (viaNpm) args.shift();

if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
  console.log(String.raw`Overgrim dev — rode na raiz do app

  npm run dev                             Copia o perfil instalado (ongoing)
  npm run dev -- zero                     Abre boas-vindas e tour com perfil limpo
  npm run dev -- upgrade "C:\backups\Overgrim"  Abre uma cópia de um perfil antigo

1. Rode o comando do perfil que você quer testar.
2. Se o app instalado continuar aberto no Windows, escolha Sair na bandeja.
3. Abra o jogo, confira o recurso em teste e encerre o dev com Ctrl+C.

Para conferir a faixa de XP no ongoing, vá a Configurações → Experiência → Formato da faixa.
Escolha Linha fina, salve e confira no jogo.

O backup de upgrade deve conter apt-data/config.json.`);
  process.exit(0);
}

const root = path.dirname(fileURLToPath(import.meta.url));
const VITE_PORT = 5199;
const children = [];
const env = { ...process.env };
delete env.OVERGRIM_DEV_PROFILE_DIR;

function run(name, cwd) {
  const child = spawn("npm", ["run", "dev"], {
    cwd: path.join(root, cwd),
    stdio: "inherit",
    shell: true,
    env,
  });
  child.on("exit", (code) => {
    console.log(`[dev] ${name} saiu (código ${code}). Fechando o resto.`);
    shutdown(code ?? 0);
  });
  children.push(child);
  return child;
}

// O Vite escuta em "localhost", que no Windows pode ser só IPv6 (::1).
async function portOpen(port) {
  for (const host of ["127.0.0.1", "::1"]) {
    if (await hostPortOpen(host, port)) return true;
  }
  return false;
}

function hostPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = net.connect(port, host);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function waitForPort(port, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await portOpen(port)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Vite não subiu na porta ${port} em ${timeoutMs / 1000}s`);
}

let closing = false;
function shutdown(code) {
  if (closing) return;
  closing = true;
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === "win32") {
      // npm via shell abre uma árvore de processos: taskkill /T fecha todos.
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      child.kill("SIGTERM");
    }
  }
  setTimeout(() => process.exit(code), 500);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

if (await portOpen(VITE_PORT)) {
  console.error(
    `[dev] A porta ${VITE_PORT} já está em uso. Outro modo dev aberto? Feche e rode de novo.`,
  );
  process.exit(1);
}

try {
  const profile = parseDevProfile(
    viaNpm && args.length === 0 ? ["ongoing"] : args,
  );
  if (viaNpm) {
    console.log("[dev] Roteiro e opções de perfil: npm run dev -- --help");
  }
  if (profile) {
    if (profile.mode === "upgrade") await validateDevSource(profile.source);
    await closeInstalledApp();
    if (closing) process.exit(0);
    env.OVERGRIM_DEV_PROFILE_DIR = await createDevProfile(profile);
    console.log(
      `[dev] Perfil ${profile.mode}: ${env.OVERGRIM_DEV_PROFILE_DIR}`,
    );
  }
} catch (err) {
  console.error(`[dev] ${err.message}`);
  process.exit(1);
}
if (closing) process.exit(0);

console.log("[dev] Subindo a interface (Vite)...");
run("renderer", "renderer");
try {
  await waitForPort(VITE_PORT);
} catch (err) {
  console.error(`[dev] ${err.message}`);
  shutdown(1);
}
if (!closing) {
  console.log("[dev] Interface no ar. Abrindo o Electron...");
  run("main", "main");
}
