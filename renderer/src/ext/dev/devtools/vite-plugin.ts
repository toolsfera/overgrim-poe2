import { execFile } from "node:child_process";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import type { Plugin } from "vite";
import {
  appOrigins,
  isTrustedAppRequest,
} from "../../../../../main/src/ext/http/request-guard";
import { RENDERER } from "../game-data/patch/files.mjs";
import { COMMANDS } from "./commands.mjs";
import { DEV_ROUTE } from "./job";
import { CommandRunner } from "./runner";

/** Em outro processo: a mesma saída do terminal, sem travar o Vite enquanto pergunta ao git. */
function projectStatus(fresh: boolean): Promise<string> {
  const script = path.join(RENDERER, "src/ext/dev/devtools/status.mjs");
  return new Promise((resolve, reject) =>
    execFile(
      process.execPath,
      [script, ...(fresh ? ["--fresh"] : [])],
      { cwd: RENDERER, windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout) => (error ? reject(error) : resolve(stdout)),
    ),
  );
}

/**
 * As rotas da aba Desenvolvedor. Como rodam programas, só atendem o próprio app neste computador
 * (as mesmas regras das rotas do Electron) e só ids da lista.
 */
export function devToolsHandler(
  runner: CommandRunner,
  origins: () => ReadonlySet<string>,
  status = projectStatus,
) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const send = (code: number, body: string) => {
      res.writeHead(code, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      res.end(body);
    };

    if (!isTrustedAppRequest(req, origins())) {
      return send(403, "null");
    }

    const { pathname, searchParams } = new URL(
      req.url ?? "/",
      "http://localhost",
    );
    const route = `${req.method} ${pathname.slice(DEV_ROUTE.length)}`;
    const job = () =>
      send(
        200,
        JSON.stringify({
          commands: runner.commands.map(({ id, label, hint }) => ({
            id,
            label,
            hint,
          })),
          job: runner.status(),
        }),
      );

    if (route === "GET job") {
      return job();
    }

    if (route === "POST run") {
      return runner.start(searchParams.get("id") ?? "")
        ? job()
        : send(409, "null");
    }

    if (route === "POST stop") {
      runner.stop();
      return job();
    }

    if (route === "GET status") {
      try {
        return send(200, await status(searchParams.has("fresh")));
      } catch (error) {
        return send(500, JSON.stringify({ error: String(error) }));
      }
    }

    send(404, "null");
  };
}

/** Só no `vite` de desenvolvimento: o build nem carrega este plugin. */
export function devToolsPlugin(): Plugin {
  return {
    name: "ext-dev-tools",
    apply: "serve",
    configureServer(server) {
      const runner = new CommandRunner(COMMANDS, RENDERER);
      const handle = devToolsHandler(runner, () =>
        appOrigins((server.httpServer?.address() as AddressInfo).port),
      );
      server.httpServer?.once("close", () => runner.stop());
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith(DEV_ROUTE)) {
          handle(req, res).catch(next);
        } else {
          next();
        }
      });
    },
  };
}

/** O build falha se algo da pasta de desenvolvimento for parar no app instalado. */
export function noDevInBuildPlugin(): Plugin {
  return {
    name: "ext-no-dev-in-build",
    apply: "build",
    generateBundle(_, bundle) {
      const leaked = Object.values(bundle)
        .flatMap((file) => (file.type === "chunk" ? file.moduleIds : []))
        .filter((id) => id.replace(/\\/g, "/").includes("/src/ext/dev/"));

      if (leaked.length) {
        this.error(`Código de desenvolvimento no build:\n${leaked.join("\n")}`);
      }
    },
  };
}
