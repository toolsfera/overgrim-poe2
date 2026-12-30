import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import { POB_APP_OPEN_ROUTE } from "../../ipc/ext/pob-app";
import { localFunction } from "../../main/src/ext/dev/local-function";
import { addExtRoutes } from "../../main/src/ext/http/ext-routes";

const openPobAppMock = vi.hoisted(() =>
  vi.fn(async () => ({
    ok: true as const,
    exe: "C:\\Fallback\\Path of Building-PoE2.exe",
    running: true,
  })),
);

vi.mock("../../main/src/ext/pob-app/pob-app", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../main/src/ext/pob-app/pob-app")>();
  return {
    ...actual,
    openPobApp: openPobAppMock,
  };
});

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

async function writeHook(
  rootDir: string,
  name: string,
  body: string,
): Promise<void> {
  const dir = path.join(rootDir, "local-assets", "local-functions");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}.mjs`), body, "utf8");
}

describe("localFunction", () => {
  it("devolve null quando desligada, mesmo com o script presente", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "overgrim-local-fn-"));
    await writeHook(tempDir, "sample-hook", "console.log('{\"ok\":true}');");

    const result = await localFunction(
      "sample-hook",
      { a: 1 },
      {
        enabled: false,
        rootDir: tempDir,
      },
    );
    expect(result).toBeNull();
  });

  it("rejeita nomes inválidos", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "overgrim-local-fn-"));

    for (const bad of ["../escape", "foo/bar", "", "with space", "a.b"]) {
      expect(
        await localFunction(bad, null, { enabled: true, rootDir: tempDir }),
      ).toBeNull();
    }
  });

  it("devolve null quando o script não existe", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "overgrim-local-fn-"));
    expect(
      await localFunction("missing-hook", null, {
        enabled: true,
        rootDir: tempDir,
      }),
    ).toBeNull();
  });

  it("repassa LOCAL_FUNCTION_PAYLOAD e lê a última linha JSON", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "overgrim-local-fn-"));
    await writeHook(
      tempDir,
      "sample-hook",
      [
        'const payload = JSON.parse(process.env.LOCAL_FUNCTION_PAYLOAD || "null");',
        'console.log("log ignorado");',
        "console.log(JSON.stringify({ ok: true, received: payload }));",
      ].join("\n"),
    );

    const result = await localFunction<{
      ok: boolean;
      received: { x: number };
    }>("sample-hook", { x: 42 }, { enabled: true, rootDir: tempDir });
    expect(result).toEqual({ ok: true, received: { x: 42 } });
  });

  it("devolve null quando o script imprime null ou falha", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "overgrim-local-fn-"));
    await writeHook(tempDir, "null-hook", 'console.log("null");');
    await writeHook(tempDir, "fail-hook", "process.exit(2);");

    expect(
      await localFunction("null-hook", null, {
        enabled: true,
        rootDir: tempDir,
      }),
    ).toBeNull();
    expect(
      await localFunction("fail-hook", null, {
        enabled: true,
        rootDir: tempDir,
      }),
    ).toBeNull();
  });
});

describe("POST /ext-api/pob-app/open com localFunction", () => {
  it("usa o retorno de localFunction quando presente", async () => {
    server = createServer();
    let seenName = "";
    addExtRoutes(server, {
      loadConfig: async () => JSON.stringify({ widgets: [] }),
      documentsDir: () => "/nao/existe",
      localFunction: async <T>(name: string) => {
        seenName = name;
        return { ok: true, exe: "C:\\PoB.exe", running: false } as T;
      },
    });
    await new Promise<void>((resolve) =>
      server!.listen(0, "127.0.0.1", resolve),
    );
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const res = await fetch(base + POB_APP_OPEN_ROUTE, {
      method: "POST",
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    expect(res.status).toBe(200);
    expect(seenName).toBe("pob-open");
    expect(await res.json()).toEqual({
      ok: true,
      exe: "C:\\PoB.exe",
      running: false,
    });
  });

  it("segue o fluxo padrão quando localFunction devolve null", async () => {
    openPobAppMock.mockClear();
    server = createServer();
    let called = false;
    addExtRoutes(server, {
      loadConfig: async () => JSON.stringify({ widgets: [] }),
      documentsDir: () => "/nao/existe",
      localFunction: async () => {
        called = true;
        return null;
      },
    });
    await new Promise<void>((resolve) =>
      server!.listen(0, "127.0.0.1", resolve),
    );
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const res = await fetch(base + POB_APP_OPEN_ROUTE, {
      method: "POST",
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    expect(res.status).toBe(200);
    expect(called).toBe(true);
    expect(openPobAppMock).toHaveBeenCalledTimes(1);
    expect(await res.json()).toEqual({
      ok: true,
      exe: "C:\\Fallback\\Path of Building-PoE2.exe",
      running: true,
    });
  });
});
