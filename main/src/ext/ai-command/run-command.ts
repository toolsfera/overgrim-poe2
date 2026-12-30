import { spawn as nodeSpawn } from "child_process";
import type { AiRunError } from "../../../../ipc/ext/ai";

export interface RunCommandOptions {
  command: string;
  args: string[];
  /** Escrito no stdin do processo, que então é fechado. */
  input: string;
  timeoutMs: number;
  maxOutputBytes: number;
}

export type RunCommandResult =
  { ok: true; output: string } | { ok: false; error: AiRunError };

/** O subconjunto de `child_process.spawn` que usamos; injetável nos testes. */
export type SpawnFn = typeof nodeSpawn;

/**
 * Executa um programa e devolve o stdout. Sem shell (`shell: false`): o comando e os
 * argumentos chegam ao programa como estão, sem expansão nem encadeamento.
 * Mata o processo ao estourar o tempo ou o tamanho de saída.
 */
export async function runCommand(
  opts: RunCommandOptions,
  spawn: SpawnFn = nodeSpawn,
): Promise<RunCommandResult> {
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (result: RunCommandResult) => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    let child: ReturnType<SpawnFn>;

    try {
      child = spawn(opts.command, opts.args, {
        shell: false,
        windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch (error) {
      finish({
        ok: false,
        error: { kind: "spawn-failed", detail: (error as Error).message },
      });
      return;
    }

    const stdout: Buffer[] = [];
    let stdoutBytes = 0;
    let stderr = "";

    const timer = setTimeout(() => {
      child.kill();
      finish({
        ok: false,
        error: { kind: "timeout", seconds: Math.round(opts.timeoutMs / 1000) },
      });
    }, opts.timeoutMs);

    child.stdout?.on("data", (chunk: Buffer) => {
      stdoutBytes += chunk.length;

      if (stdoutBytes > opts.maxOutputBytes) {
        child.kill();
        finish({ ok: false, error: { kind: "output-too-large" } });
        return;
      }

      stdout.push(chunk);
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      // Só o começo: serve para mostrar o erro ao usuário.
      if (stderr.length < 4000) {
        stderr += chunk.toString("utf8");
      }
    });

    child.on("error", (error) => {
      finish({
        ok: false,
        error: { kind: "spawn-failed", detail: error.message },
      });
    });
    child.on("close", (code) => {
      if (code === 0) {
        finish({ ok: true, output: Buffer.concat(stdout).toString("utf8") });
      } else {
        finish({
          ok: false,
          error: { kind: "exit-code", code, stderr: stderr.slice(0, 4000) },
        });
      }
    });

    // EPIPE quando o programa sai sem ler o stdin: o resultado vem pelo "close".
    child.stdin?.on("error", () => {});
    child.stdin?.end(opts.input, "utf8");
  });
}
