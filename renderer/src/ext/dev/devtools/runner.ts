import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import type { Command } from "./commands.mjs";
import type { JobStatus } from "./job";

/** Sobra das últimas linhas: o erro de um teste fica sempre no fim. */
const OUTPUT_LIMIT = 40_000;
// eslint-disable-next-line no-control-regex
const COLORS = /\u001b\[[0-9;?]*[A-Za-z]/g;

/** Roda um comando da lista por vez e guarda a saída do último. */
export class CommandRunner {
  private job: JobStatus | null = null;
  private child: ChildProcess | null = null;

  constructor(
    readonly commands: readonly Command[],
    private readonly cwd: string,
  ) {}

  status(): JobStatus | null {
    return this.job;
  }

  /** `false` quando o id não existe ou já há um rodando. */
  start(id: string): boolean {
    const command = this.commands.find((command) => command.id === id);

    if (!command || this.job?.state === "running") {
      return false;
    }

    this.job = {
      id,
      label: command.label,
      state: "running",
      step: null,
      failed: [],
      output: "",
      startedAt: Date.now(),
      endedAt: null,
    };
    this.run(command, this.job);
    return true;
  }

  stop(): void {
    if (this.job?.state !== "running") {
      return;
    }

    this.job.state = "stopped";
    const pid = this.child?.pid;

    if (!pid) {
      return;
    }

    // O vitest abre outros processos: no Windows, matar só o primeiro deixaria os demais.
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"]);
    } else {
      this.child?.kill("SIGTERM");
    }
  }

  /** Um passo que falha não esconde o resultado dos outros. */
  private async run(command: Command, job: JobStatus): Promise<void> {
    for (const step of command.steps) {
      if (job.state !== "running") {
        break;
      }

      if (command.steps.length > 1) {
        job.step = step.name;
        this.write(job, `${job.output ? "\n" : ""}--- ${step.name} ---\n`);
      }

      const code = await this.exec(step.args, job);

      if (code !== 0 && job.state === "running") {
        job.failed.push(step.name);
      }
    }

    if (job.state === "running") {
      job.state = job.failed.length ? "failed" : "passed";
    }

    job.step = null;
    job.endedAt = Date.now();
  }

  private exec(args: string[], job: JobStatus): Promise<number | null> {
    return new Promise((resolve) => {
      const child = spawn(process.execPath, args, {
        cwd: this.cwd,
        env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", CI: "1" },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
      this.child = child;

      for (const stream of [child.stdout, child.stderr]) {
        stream
          .setEncoding("utf8")
          .on("data", (text: string) => this.write(job, text));
      }

      child.once("error", (error) => {
        this.write(job, `${error.message}\n`);
        resolve(null);
      });
      child.once("close", resolve);
    });
  }

  private write(job: JobStatus, text: string): void {
    job.output = (job.output + text.replace(COLORS, "")).slice(-OUTPUT_LIMIT);
  }
}
