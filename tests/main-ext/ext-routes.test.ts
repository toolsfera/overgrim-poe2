import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "http";
import type { AddressInfo } from "net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AI_RUN_ROUTE, EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import { GAME_FILES_ROUTE } from "../../ipc/ext/game-language";
import { TOOL_STORAGE_ROUTE } from "../../ipc/ext/tool-storage";
import { TRADE_LOGIN_ROUTE } from "../../ipc/ext/trade-login";
import { addExtRoutes } from "../../main/src/ext/http/ext-routes";
import { ToolStorage } from "../../main/src/ext/http/tool-storage";

let server: Server | undefined;
let tempDir: string | undefined;

afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server!.close(resolve));
  }

  server = undefined;

  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }

  tempDir = undefined;
});

/** Sobe o servidor com uma config salva qualquer e devolve a URL base. */
async function start(
  ext: unknown,
  devServerUrl?: string,
  toolStorage?: ToolStorage,
  config: object = {},
): Promise<string> {
  server = createServer();
  addExtRoutes(server, {
    loadConfig: async () => JSON.stringify({ widgets: [], ext, ...config }),
    documentsDir: () => "/nao/existe",
    devServerUrl,
    toolStorage,
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
}

const echoAi = {
  ai: {
    enabled: true,
    command: process.execPath,
    args: [
      "-e",
      "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write('['+s+']'))",
    ],
    timeoutSeconds: 10,
  },
};

const post = (
  base: string,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  fetch(base + AI_RUN_ROUTE, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      [EXT_CLIENT_HEADER]: "1",
      ...headers,
    },
    body: JSON.stringify(body),
  });

describe("rota de IA", () => {
  it("executa o comando da config salva com o pedido no stdin", async () => {
    const base = await start(echoAi);
    const res = await post(base, { prompt: "oi" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, output: "[oi]" });
  });

  it("recusa sem o cabeçalho do app", async () => {
    const base = await start(echoAi);
    const res = await fetch(base + AI_RUN_ROUTE, {
      method: "POST",
      body: JSON.stringify({ prompt: "oi" }),
    });
    expect(res.status).toBe(403);
  });

  it("recusa origem de outro site", async () => {
    const base = await start(echoAi);
    const res = await post(
      base,
      { prompt: "oi" },
      { origin: "https://evil.example" },
    );
    expect(res.status).toBe(403);
  });

  it("aceita a origem do próprio app e a do servidor de dev", async () => {
    const base = await start(echoAi, "http://localhost:5173");
    expect((await post(base, { prompt: "a" }, { origin: base })).status).toBe(
      200,
    );
    expect(
      (await post(base, { prompt: "a" }, { origin: "http://localhost:5173" }))
        .status,
    ).toBe(200);
  });

  it("não executa quando a IA está desligada ou sem comando", async () => {
    let base = await start({ ai: { ...echoAi.ai, enabled: false } });
    expect(await (await post(base, { prompt: "x" })).json()).toEqual({
      ok: false,
      error: { kind: "disabled" },
    });
    await new Promise((resolve) => server!.close(resolve));

    base = await start({ ai: { enabled: true, command: "" } });
    expect(await (await post(base, { prompt: "x" })).json()).toEqual({
      ok: false,
      error: { kind: "not-configured" },
    });
  });

  it("ignora qualquer comando enviado na requisição", async () => {
    const base = await start(echoAi);
    const res = await post(base, {
      prompt: "p",
      command: "rm",
      args: ["-rf", "/"],
    });
    expect(await res.json()).toEqual({ ok: true, output: "[p]" });
  });

  it("valida o corpo", async () => {
    const base = await start(echoAi);
    const res = await post(base, { prompt: 42 });
    expect((await res.json()).error.kind).toBe("bad-request");
  });

  it("outras rotas do prefixo dão 404", async () => {
    const base = await start(echoAi);
    const res = await fetch(`${base}/ext-api/nada`, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    expect(res.status).toBe(404);
  });
});

describe("tool storage", () => {
  const clientHeaders = { [EXT_CLIENT_HEADER]: "1" };

  it("responde sem conteúdo quando a chave ainda não foi salva", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const base = await start({}, undefined, new ToolStorage(tempDir));
    const res = await fetch(`${base}${TOOL_STORAGE_ROUTE}craft-recipes`, {
      headers: clientHeaders,
    });
    expect(res.status).toBe(204);
  });

  it("persiste JSON válido e sobrevive à reinicialização em outra porta", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const dir = tempDir;
    const base1 = await start({}, undefined, new ToolStorage(dir));
    const payload = [{ id: "r1", name: "Anel de resistência" }];

    const putRes = await fetch(`${base1}${TOOL_STORAGE_ROUTE}craft-recipes`, {
      method: "PUT",
      headers: { ...clientHeaders, "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(putRes.status).toBe(204);

    await new Promise((resolve) => server!.close(resolve));
    server = undefined;

    const base2 = await start({}, undefined, new ToolStorage(dir));
    const getRes = await fetch(`${base2}${TOOL_STORAGE_ROUTE}craft-recipes`, {
      headers: clientHeaders,
    });
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toEqual({ value: payload });
  });

  it("arquivo estragado vira reserva e a chave volta a gravar", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const file = path.join(tempDir, "endgame.json");
    await writeFile(file, '{"Ana":');
    const storage = new ToolStorage(tempDir);
    expect(await storage.read("endgame")).toBeNull();
    expect(await readFile(`${file}.broken`, "utf8")).toBe('{"Ana":');
    await storage.write("endgame", "{}");
    expect(await storage.read("endgame")).toEqual({ value: {} });
  });

  it("recusa JSON inválido com 400", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const base = await start({}, undefined, new ToolStorage(tempDir));
    const res = await fetch(`${base}${TOOL_STORAGE_ROUTE}craft-recipes`, {
      method: "PUT",
      headers: { ...clientHeaders, "content-type": "application/json" },
      body: "{invalido",
    });
    expect(res.status).toBe(400);
  });

  it("dá 404 para chave desconhecida ou path traversal", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const base = await start({}, undefined, new ToolStorage(tempDir));
    const unknownRes = await fetch(`${base}${TOOL_STORAGE_ROUTE}unknown`, {
      headers: clientHeaders,
    });
    expect(unknownRes.status).toBe(404);

    const traversalRes = await fetch(`${base}${TOOL_STORAGE_ROUTE}../config`, {
      headers: clientHeaders,
    });
    expect(traversalRes.status).toBe(404);
  });

  it("recusa requisições sem cabeçalho do app ou de origem não confiável", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const base = await start({}, undefined, new ToolStorage(tempDir));
    const noHeader = await fetch(`${base}${TOOL_STORAGE_ROUTE}craft-recipes`);
    expect(noHeader.status).toBe(403);

    const badOrigin = await fetch(`${base}${TOOL_STORAGE_ROUTE}craft-recipes`, {
      headers: { ...clientHeaders, origin: "https://evil.example" },
    });
    expect(badOrigin.status).toBe(403);
  });

  it("serializa gravações simultâneas na mesma chave sem erro", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "ext-tool-storage-"));
    const base = await start({}, undefined, new ToolStorage(tempDir));
    const url = `${base}${TOOL_STORAGE_ROUTE}craft-active`;
    const put = (value: string) =>
      fetch(url, {
        method: "PUT",
        headers: { ...clientHeaders, "content-type": "application/json" },
        body: JSON.stringify(value),
      });

    const results = await Promise.all([
      put("first"),
      put("second"),
      put("third"),
    ]);
    expect(results.map((result) => result.status)).toEqual([204, 204, 204]);

    const getRes = await fetch(url, { headers: clientHeaders });
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toEqual({ value: "third" });
  });
});

describe("login do trade", () => {
  /** Servidor que anota os sites pedidos em vez de abrir uma janela. */
  async function startWithLogin(opened: string[]): Promise<string> {
    server = createServer();
    addExtRoutes(server, {
      loadConfig: async () => JSON.stringify({ widgets: [], ext: {} }),
      documentsDir: () => "/nao/existe",
      openTradeLogin: async (host) => {
        opened.push(host);
      },
    });
    await new Promise<void>((resolve) =>
      server!.listen(0, "127.0.0.1", resolve),
    );
    return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
  }

  const login = (base: string, host: string, headers = {}) =>
    fetch(`${base}${TRADE_LOGIN_ROUTE}?host=${encodeURIComponent(host)}`, {
      method: "POST",
      headers: { [EXT_CLIENT_HEADER]: "1", ...headers },
    });

  it("abre a janela no site do trade e responde quando ela fecha", async () => {
    const opened: string[] = [];
    const res = await login(await startWithLogin(opened), "br.pathofexile.com");
    expect(res.status).toBe(200);
    expect(opened).toEqual(["br.pathofexile.com"]);
  });

  it("não abre outro site nem atende outra origem", async () => {
    const opened: string[] = [];
    const base = await startWithLogin(opened);
    expect((await login(base, "pathofexile.com.evil.example")).status).toBe(
      400,
    );
    expect(
      (
        await login(base, "br.pathofexile.com", {
          origin: "https://evil.example",
        })
      ).status,
    ).toBe(403);
    expect(opened).toEqual([]);
  });
});

describe("idioma do jogo", () => {
  const ask = async (gameConfig?: string, clientLog?: string) => {
    const base = await start({}, undefined, undefined, {
      gameConfig,
      clientLog,
    });
    const res = await fetch(base + GAME_FILES_ROUTE, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    return await res.json();
  };

  it("lê o arquivo de configuração escolhido", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "idioma-"));
    const file = path.join(tempDir, "config.ini");
    await writeFile(file, "[LANGUAGE]\r\nlanguage=pt-BR\r\n");
    expect(await ask(file)).toMatchObject({ language: "pt" });
  });

  it("sem o arquivo, responde que não sabe", async () => {
    expect(await ask()).toMatchObject({ language: null });
  });

  it("diz se o log existe no caminho escolhido", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "log-"));
    const file = path.join(tempDir, "Client.txt");
    expect(await ask(undefined, file)).toMatchObject({ logFound: false });
    await new Promise((resolve) => server!.close(resolve));
    await writeFile(file, "");
    expect(await ask(undefined, file)).toMatchObject({ logFound: true });
  });
});
