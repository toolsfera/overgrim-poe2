import { fork, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type {
  EngineBuild,
  EngineQuery,
  PobEngineResponse,
} from "../../../../ipc/ext/pob-engine";
import { findPobExe, type PobAppOptions } from "../pob-app/pob-app";

const TIMEOUT_MS = 20_000;
/**
 * Aberto, o motor ocupa uns 650 MB e responde em 0,2 s; abrir de novo leva uns 4 s. Meio minuto cobre quem
 * consulta uma peça atrás da outra e devolve a memória ao jogo logo depois.
 */
const IDLE_MS = 30_000;

/** O que o motor usa do processo; nos testes, um processo falso. */
export type EngineChild = Pick<
  ChildProcess,
  "send" | "kill" | "on" | "removeAllListeners" | "pid"
>;

export interface PobEngineOptions {
  /** `worker.js` empacotado. */
  worker: string;
  /** Pastas candidatas com os `.lua` do addon (empacotado e dev); vale a primeira que existe. */
  scripts: string[];
  /** Pasta vazia do app, no lugar da pasta do usuário do PoB. */
  userDir: string;
  timeoutMs?: number;
  idleMs?: number;
  start?: (pobDir: string, scriptsDir: string) => EngineChild;
}

/** Pasta do PoB instalado que tem o motor; `null` sem ele. */
export async function findPobEngine(
  where: PobAppOptions,
): Promise<string | null> {
  const exe = await findPobExe(where);

  if (!exe) {
    return null;
  }

  const dir = path.dirname(exe);

  try {
    for (const file of ["lua51.dll", "Launch.lua"]) {
      await fs.access(path.join(dir, file));
    }

    return dir;
  } catch {
    return null;
  }
}

class EngineTimeout extends Error {}

/** Respostas guardadas; passando disto, sai a mais antiga. */
const MAX_ANSWERS = 500;

/**
 * Perguntas ao motor do PoB, uma por vez, num processo próprio que abre na primeira e fecha
 * depois de um tempo parado. A resposta de uma pergunta repetida sobre a mesma build vem da memória.
 */
export class PobEngine {
  private child: EngineChild | null = null;
  private pobDir = "";
  private build = "";
  /** Por build e pergunta: valem mesmo depois de o motor fechar ou de a build mudar e voltar. */
  private readonly answers = new Map<string, PobEngineResponse>();
  private queue: Promise<unknown> = Promise.resolve();
  private idle: ReturnType<typeof setTimeout> | undefined;
  private lastId = 0;
  private imported: { id: string; xml: string } | undefined;

  constructor(private readonly options: PobEngineOptions) {}

  async ask(
    pobDir: string,
    build: EngineBuild,
    query: EngineQuery,
  ): Promise<PobEngineResponse> {
    const turn = this.queue.then(
      async () => await this.answer(pobDir, build, query),
    );
    this.queue = turn.catch(() => undefined);
    return await turn;
  }

  /** A build salva com o personagem que o PoB acabou de baixar; `null` se ele não conseguiu. */
  async importCharacter(
    pobDir: string,
    xml: string,
    character: object,
  ): Promise<string | null> {
    const id = createHash("sha1")
      .update(xml)
      .update(JSON.stringify(character))
      .digest("hex");
    const turn = this.queue.then(async () => {
      if (this.imported?.id === id) {
        return this.imported.xml;
      }

      clearTimeout(this.idle);

      try {
        if (!this.child || this.pobDir !== pobDir) {
          await this.open(pobDir);
        }

        // A build aberta no motor passa a ser esta.
        this.build = "";
        const reply = await this.exchange({ op: "import", xml, character });

        if (!reply.ok || typeof reply.result !== "string") {
          return null;
        }

        this.imported = { id, xml: reply.result };
        return reply.result;
      } catch {
        this.stop();
        return null;
      } finally {
        this.rest();
      }
    });
    this.queue = turn.catch(() => undefined);
    return await turn;
  }

  stop(): void {
    clearTimeout(this.idle);
    this.child?.removeAllListeners("exit");
    this.child?.kill();
    this.child = null;
    this.build = "";
  }

  private async answer(
    pobDir: string,
    build: EngineBuild,
    query: EngineQuery,
  ): Promise<PobEngineResponse> {
    clearTimeout(this.idle);
    const id = createHash("sha1")
      .update(pobDir)
      .update(JSON.stringify(build))
      .digest("hex");
    const key = `${id}:${JSON.stringify(query)}`;
    const known = this.answers.get(key);

    if (known) {
      this.rest();
      return known;
    }

    try {
      if (!this.child || this.pobDir !== pobDir) {
        await this.open(pobDir);
      }

      if (this.build !== id) {
        this.build = "";
        const loaded = await this.exchange({ op: "load", ...build });

        if (!loaded.ok) {
          return this.failed(loaded.detail);
        }

        this.build = id;
      }

      const reply = await this.exchange(query);

      if (!reply.ok) {
        return this.failed(reply.detail);
      }

      const response = {
        ok: true,
        result: reply.result,
      } as PobEngineResponse;
      this.answers.set(key, response);
      const [oldest] = this.answers.keys();

      if (this.answers.size > MAX_ANSWERS) {
        this.answers.delete(oldest);
      }

      return response;
    } catch (error) {
      // Travou ou caiu: o próximo pedido abre outro processo.
      this.stop();

      if (error instanceof EngineTimeout) {
        return { ok: false, error: "timeout" };
      }

      return this.failed((error as Error).message);
    } finally {
      this.rest();
    }
  }

  private failed(detail?: string): PobEngineResponse {
    return { ok: false, error: "failed", detail };
  }

  private rest(): void {
    clearTimeout(this.idle);
    this.idle = setTimeout(() => {
      this.stop();
    }, this.options.idleMs ?? IDLE_MS);
    this.idle.unref();
  }

  private async open(pobDir: string): Promise<void> {
    this.stop();
    const { start = this.fork, userDir } = this.options;
    await fs.mkdir(userDir, { recursive: true });
    this.child = start(pobDir, await this.scriptsDir());
    this.pobDir = pobDir;

    try {
      // O jogo vem antes da conta.
      if (this.child.pid) {
        os.setPriority(
          this.child.pid,
          os.constants.priority.PRIORITY_BELOW_NORMAL,
        );
      }
    } catch {
      // Sem permissão para mudar a prioridade: segue na normal.
    }
  }

  private async scriptsDir(): Promise<string> {
    for (const dir of this.options.scripts) {
      try {
        await fs.access(path.join(dir, "host.lua"));
        return dir;
      } catch {
        // Próxima candidata.
      }
    }

    throw new Error("engine scripts not found");
  }

  private readonly fork = (pobDir: string, scriptsDir: string): EngineChild =>
    fork(this.options.worker, [pobDir, scriptsDir], {
      cwd: pobDir,
      env: {
        SystemRoot: process.env.SystemRoot,
        PATH: process.env.PATH,
        // Barra no fim: o PoB junta os nomes direto.
        POB_ENGINE_USER: this.options.userDir + path.sep,
        ELECTRON_RUN_AS_NODE: "1",
      },
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });

  private async exchange(
    request: object,
  ): Promise<{ ok: boolean; result?: unknown; detail?: string }> {
    const child = this.child!;
    const id = ++this.lastId;
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        done();
        reject(new EngineTimeout());
      }, this.options.timeoutMs ?? TIMEOUT_MS);
      const done = () => {
        clearTimeout(timer);
        child.removeAllListeners("message");
        child.removeAllListeners("exit");
        child.removeAllListeners("error");
      };
      child.on("message", (message) => {
        const reply = message as { id: number; text: string };

        if (reply.id !== id) {
          return;
        }

        done();

        try {
          resolve(JSON.parse(reply.text) as { ok: boolean });
        } catch {
          reject(new Error("invalid engine answer"));
        }
      });
      child.on("exit", (code) => {
        done();
        reject(new Error(`engine exited (${code ?? "killed"})`));
      });
      child.on("error", (error) => {
        done();
        reject(error);
      });
      child.send({ id, text: JSON.stringify(request) });
    });
  }
}
