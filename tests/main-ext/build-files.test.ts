import fs from "fs";
import { createServer, type Server } from "http";
import type { AddressInfo } from "net";
import os from "os";
import path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import {
  BUILD_FILE_READ_ROUTE,
  BUILD_FILE_TRASH_ROUTE,
  BUILD_FILES_ROUTE,
} from "../../ipc/ext/build-files";
import { resolveBuildFolder } from "../../main/src/ext/build-files/build-files";
import { addExtRoutes } from "../../main/src/ext/http/ext-routes";

// Criada já na coleta: a tabela do it.each abaixo usa o caminho.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "overgrim-"));
let server: Server | undefined;

/** Documentos/Path of Building (PoE2)/Builds com uma subpasta e arquivos de outros tipos. */
beforeAll(() => {
  const builds = path.join(tmp, "docs", "Path of Building (PoE2)", "Builds");
  fs.mkdirSync(path.join(builds, "Liga"), { recursive: true });
  fs.writeFileSync(path.join(builds, "a.xml"), "<PathOfBuilding/>");
  fs.writeFileSync(path.join(builds, "Liga", "b.xml"), "<PathOfBuilding2/>");
  fs.writeFileSync(path.join(builds, "notas.txt"), "x");
  fs.writeFileSync(path.join(tmp, "segredo.xml"), "fora da pasta");

  try {
    fs.symlinkSync(
      path.join(tmp, "segredo.xml"),
      path.join(builds, "link.xml"),
    );
  } catch {
    // Windows sem modo desenvolvedor não cria links: o caso "link.xml" vira arquivo
    // inexistente, que também tem que ser recusado.
  }

  const plans = path.join(tmp, "planos");
  fs.mkdirSync(plans);
  fs.writeFileSync(path.join(plans, "guia.build.json"), "{}");
  fs.writeFileSync(path.join(plans, "outro.json"), "{}");
});

afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server!.close(resolve));
  }

  server = undefined;
});

/** Caminhos que a rota mandou para a "lixeira" (o teste não apaga nada). */
let trashed: string[] = [];

async function start(ext: unknown = {}): Promise<string> {
  trashed = [];
  server = createServer();
  addExtRoutes(server, {
    loadConfig: async () => JSON.stringify({ ext }),
    documentsDir: () => path.join(tmp, "docs"),
    trashItem: async (fullPath) => {
      trashed.push(fullPath);
    },
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
}

const get = async (url: string) =>
  (await fetch(url, { headers: { [EXT_CLIENT_HEADER]: "1" } })).json();

describe("rotas de arquivos de build", () => {
  it("lista os XMLs da pasta padrão do PoB, com subpastas", async () => {
    const base = await start();
    const body = await get(`${base}${BUILD_FILES_ROUTE}?kind=pob`);
    expect(body.ok).toBe(true);
    expect(
      body.files.map((file: { file: string }) => file.file).sort(),
    ).toEqual(["Liga/b.xml", "a.xml"]);
  });

  it("usa a pasta configurada para os .build.json", async () => {
    const base = await start({
      buildChecker: { gameBuildPlansFolder: path.join(tmp, "planos") },
    });
    const body = await get(`${base}${BUILD_FILES_ROUTE}?kind=plan`);
    expect(body.files.map((file: { file: string }) => file.file)).toEqual([
      "guia.build.json",
    ]);
  });

  it("lê um arquivo listado", async () => {
    const base = await start();
    const body = await get(
      `${base}${BUILD_FILE_READ_ROUTE}?kind=pob&file=${encodeURIComponent("Liga/b.xml")}`,
    );
    expect(body).toEqual({ ok: true, contents: "<PathOfBuilding2/>" });
  });

  it.each([
    ["../../segredo.xml", "subir de pasta"],
    ["link.xml", "link simbólico para fora"],
    ["notas.txt", "extensão de outro tipo"],
    [path.join(tmp, "segredo.xml"), "caminho absoluto"],
  ])("recusa %s (%s)", async (file) => {
    const base = await start();
    const body = await get(
      `${base}${BUILD_FILE_READ_ROUTE}?kind=pob&file=${encodeURIComponent(file)}`,
    );
    expect(body).toEqual({ ok: false, error: { kind: "invalid-file" } });
  });

  it("pasta inexistente vira folder-not-found", async () => {
    const base = await start({
      buildChecker: { pobFolder: path.join(tmp, "nada") },
    });
    const body = await get(`${base}${BUILD_FILES_ROUTE}?kind=pob`);
    expect(body.error.kind).toBe("folder-not-found");
  });

  it("tipo inválido é recusado", async () => {
    const base = await start();
    expect((await get(`${base}${BUILD_FILES_ROUTE}?kind=exe`)).ok).toBe(false);
  });
});

describe("lixeira de builds do PoB", () => {
  const post = async (url: string) =>
    await fetch(url, { method: "POST", headers: { [EXT_CLIENT_HEADER]: "1" } });

  it("manda o arquivo escolhido para a lixeira", async () => {
    const base = await start();
    const res = await post(
      `${base}${BUILD_FILE_TRASH_ROUTE}?kind=pob&file=${encodeURIComponent("Liga/b.xml")}`,
    );
    expect(await res.json()).toEqual({ ok: true });
    expect(trashed).toHaveLength(1);
    expect(path.basename(trashed[0])).toBe("b.xml");
  });

  it.each([
    ["../../segredo.xml", "subir de pasta"],
    ["link.xml", "link simbólico para fora"],
    ["notas.txt", "extensão de outro tipo"],
    ["nao-existe.xml", "arquivo inexistente"],
  ])("recusa %s (%s)", async (file) => {
    const base = await start();
    const res = await post(
      `${base}${BUILD_FILE_TRASH_ROUTE}?kind=pob&file=${encodeURIComponent(file)}`,
    );
    expect(await res.json()).toEqual({
      ok: false,
      error: { kind: "invalid-file" },
    });
    expect(trashed).toEqual([]);
  });

  it("não mexe nos guias do jogo", async () => {
    const base = await start({
      buildChecker: { gameBuildPlansFolder: path.join(tmp, "planos") },
    });
    const res = await post(
      `${base}${BUILD_FILE_TRASH_ROUTE}?kind=plan&file=guia.build.json`,
    );
    expect((await res.json()).ok).toBe(false);
    expect(trashed).toEqual([]);
  });

  it("só aceita POST", async () => {
    const base = await start();
    const body = await get(
      `${base}${BUILD_FILE_TRASH_ROUTE}?kind=pob&file=a.xml`,
    );
    expect(body).toEqual({ error: "not-found" });
    expect(trashed).toEqual([]);
  });
});

describe("resolveBuildFolder", () => {
  it("padrões dentro de Documentos", () => {
    const empty = { pobFolder: "", gameBuildPlansFolder: "" };
    expect(resolveBuildFolder("pob", empty, "/d")).toBe(
      path.join("/d", "Path of Building (PoE2)", "Builds"),
    );
    expect(resolveBuildFolder("plan", empty, "/d")).toBe(
      path.join("/d", "My Games", "Path of Exile 2"),
    );
  });
});
