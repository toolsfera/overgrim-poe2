import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { COMMANDS } from "./commands.mjs";
import { CommandRunner } from "./runner";
import { buildStatus, cachedOnline, CACHE_MS, readSpecs } from "./status.mjs";
import { devToolsHandler, noDevInBuildPlugin } from "./vite-plugin";

const work = mkdtempSync(join(tmpdir(), "devtools-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

const online = {
  latest: { value: { game: "1.0.0c", export: "1.0.0.5.3" } },
  upstream: { value: { ours: "1.0.4", latest: "1.0.4", missing: [] } },
  published: { value: "1.0.0c" },
};
const facts = {
  data: { game: "1.0.0c", export: "1.0.0.5.3" },
  online,
  checkedAt: 0,
  specs: [],
  git: { branch: "main", unpushed: 0, uncommitted: 0 },
  report: null,
};
const ids = (list: { id: string }[]) => list.map((count) => count.id);

describe("situação do projeto", () => {
  it("tudo em dia não avisa nada", () => {
    const status = buildStatus(facts);
    expect(status.notices).toEqual([]);
    expect(status.local?.notices).toEqual([]);
    expect(status.versions.map((version) => version.state)).toEqual([
      "current",
      "current",
    ]);
  });

  it("patch novo vem antes do Exiled Exchange 2 atrás", () => {
    const status = buildStatus({
      ...facts,
      online: {
        ...online,
        upstream: {
          value: {
            ours: "1.0.4",
            latest: "1.0.6",
            missing: ["1.0.5", "1.0.6"],
          },
        },
        latest: { value: { game: "1.0.0d", export: "1.0.0.6" } },
      },
    });
    expect(ids(status.notices)).toEqual(["patch", "upstream"]);
    expect(status.notices[1].ask).toContain("1.0.5, 1.0.6");
    expect(status.versions.map((version) => version.state)).toEqual([
      "behind",
      "behind",
    ]);
  });

  it("fonte fora do ar nunca vira em dia", () => {
    const error = { error: "sem rede" };
    const status = buildStatus({
      ...facts,
      online: { latest: error, upstream: error, published: error },
    });
    expect(ids(status.notices)).toEqual(["offline"]);
    expect(status.versions.map((version) => version.state)).toEqual([
      "unknown",
      "unknown",
    ]);
  });

  it("o que é deste computador fica na parte local", () => {
    const status = buildStatus({
      ...facts,
      git: { branch: "main", unpushed: 12, uncommitted: 1 },
      report: { updatedAt: "2026-12-23T00:00:00Z", pending: true, text: "" },
    });
    expect(status.notices).toEqual([]);
    expect(ids(status.local!.notices)).toEqual([
      "review",
      "unpushed",
      "uncommitted",
    ]);
  });

  it("internet vale por meia hora; pedir de novo ou falhar busca outra vez", async () => {
    const file = join(work, "cache.json");
    const ask = vi.fn(async () => online);
    const entry = (now: number, fresh = false) =>
      cachedOnline({ file, ask, now, fresh });
    await entry(1000);
    expect((await entry(CACHE_MS)).checkedAt).toBe(1000);
    expect(ask).toHaveBeenCalledTimes(1);
    await entry(2000, true);
    await entry(2000 + CACHE_MS);
    expect(ask).toHaveBeenCalledTimes(3);

    const other = join(work, "failed.json");
    const failing = vi.fn(async () => ({ ...online, latest: { error: "x" } }));
    await cachedOnline({ file: other, ask: failing, now: 1 });
    await cachedOnline({ file: other, ask: failing, now: 2 });
    expect(failing).toHaveBeenCalledTimes(2);
  });

  it("lê o título da spec e ignora pasta sem spec", () => {
    mkdirSync(join(work, "doing/uma"), { recursive: true });
    mkdirSync(join(work, "backlog/vazia"), { recursive: true });
    writeFileSync(join(work, "doing/uma/spec.md"), "# Uma coisa\r\n\r\ntexto");
    expect(readSpecs(work)).toEqual([
      { id: "uma", stage: "doing", title: "Uma coisa" },
    ]);
  });

  it("toda spec aberta do projeto tem nome próprio", () => {
    for (const spec of readSpecs()) {
      expect(spec.title).not.toBe("Objetivo");
    }
  });
});

const script = (code: string) => ({ name: code, args: ["-e", code] });
const runner = () =>
  new CommandRunner(
    [
      {
        id: "mix",
        label: "Mix",
        hint: "",
        steps: [
          script("console.log('\\u001b[31mum\\u001b[0m');process.exit(1)"),
          script("console.log('dois')"),
        ],
      },
      {
        id: "long",
        label: "Longo",
        hint: "",
        steps: [script("setInterval(()=>{},1000)"), script("console.log(1)")],
      },
    ],
    work,
  );
const ended = (runner: CommandRunner) =>
  vi.waitFor(() => expect(runner.status()?.endedAt).not.toBeNull(), 15_000);

describe("comandos", () => {
  it("segue depois de um passo que falha e diz qual foi", async () => {
    const commandRunner = runner();
    expect(commandRunner.start("mix")).toBe(true);
    await ended(commandRunner);
    expect(commandRunner.status()).toMatchObject({ state: "failed" });
    expect(commandRunner.status()!.failed).toHaveLength(1);
    expect(commandRunner.status()!.output).toMatch(/\num\n[^]*\ndois\n/);
  });

  it("um por vez, só da lista, e parar encerra", async () => {
    const commandRunner = runner();
    expect(commandRunner.start("rm -rf")).toBe(false);
    commandRunner.start("long");
    expect(commandRunner.start("mix")).toBe(false);
    commandRunner.stop();
    await ended(commandRunner);
    expect(commandRunner.status()!.state).toBe("stopped");
    expect(commandRunner.start("mix")).toBe(true);
    await ended(commandRunner);
  });

  it("a lista não publica nem mexe no git", () => {
    const all = COMMANDS.flatMap((entry) =>
      entry.steps.flatMap((step) => step.args),
    );
    expect(all.join(" ")).not.toMatch(/\b(git|push|publish|commit)\b/);
  });
});

describe("rotas do servidor de desenvolvimento", () => {
  let server: Server;
  let base = "";
  const commandRunner = runner();
  beforeAll(async () => {
    const handle = devToolsHandler(
      commandRunner,
      () => new Set([base]),
      async (fresh) => JSON.stringify({ fresh }),
    );
    server = createServer((req, res) => {
      handle(req, res).catch(() => res.destroy());
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());
  const call = (route: string, init: RequestInit = {}) =>
    fetch(`${base}/__dev/${route}`, {
      ...init,
      headers: { [EXT_CLIENT_HEADER]: "1", ...init.headers },
    });

  it("recusa sem o cabeçalho e de outro site", async () => {
    expect((await fetch(`${base}/__dev/job`)).status).toBe(403);
    const other = { origin: "https://exemplo.com" };
    const run = await call("run?id=mix", { method: "POST", headers: other });
    expect(run.status).toBe(403);
    expect(commandRunner.status()).toBeNull();
  });

  it("recusa id fora da lista, GET que roda e rota que não existe", async () => {
    expect((await call("run?id=x", { method: "POST" })).status).toBe(409);
    expect((await call("run?id=mix")).status).toBe(404);
    expect((await call("nada")).status).toBe(404);
    expect(commandRunner.status()).toBeNull();
  });

  it("entrega a situação e roda o que está na lista", async () => {
    expect(await (await call("status?fresh")).json()).toEqual({ fresh: true });
    const { commands, job } = await (
      await call("run?id=mix", { method: "POST" })
    ).json();
    expect(commands[0]).toEqual({ id: "mix", label: "Mix", hint: "" });
    expect(job.state).toBe("running");
    await ended(commandRunner);
  });
});

describe("app instalado", () => {
  const build = (id: string) => {
    const { generateBundle } = noDevInBuildPlugin();
    const error = vi.fn();
    (generateBundle as (...args: unknown[]) => void).call({ error }, null, {
      "a.js": { type: "chunk", moduleIds: [id] },
      "a.css": { type: "asset" },
    });
    return error;
  };

  it("o build falha se a pasta de desenvolvimento entrar", () => {
    expect(build("C:\\x\\src\\ext\\dev\\devtools\\job.ts")).toBeCalled();
    expect(build("C:/x/src/ext/ui/i18n.ts")).not.toBeCalled();
  });
});
