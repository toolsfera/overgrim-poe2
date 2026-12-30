import fs from "node:fs";
import { createServer, type Server } from "http";
import type { AddressInfo } from "net";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import {
  LOOT_FILTER_MAX_BYTES,
  LOOT_FILTER_OPEN_FOLDER_ROUTE,
  LOOT_FILTER_SOURCE_ROUTE,
  LOOT_FILTER_WRITE_ROUTE,
} from "../../ipc/ext/loot-filter";
import { addExtRoutes } from "../../main/src/ext/http/ext-routes";
import {
  getLootFilterSource,
  type LootFilterSourceDeps,
} from "../../main/src/ext/loot-filter/source";
import {
  lootFilterFolder,
  syncLootFilterSounds,
  usesCustomSounds,
  writeLootFilter,
} from "../../main/src/ext/loot-filter/write";

const SHA = "a".repeat(40);
const FILTER = "Show\n  $type->test\n";
const HOUR = 3600_000;

let tmp: string;
let server: Server | undefined;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "loot-filter-"));
  fs.writeFileSync(path.join(tmp, "bundled.filter"), "bundled $type->x");
});
afterEach(async () => {
  if (server) {
    await new Promise((resolve) => server!.close(resolve));
  }

  server = undefined;
  fs.rmSync(tmp, { recursive: true, force: true });
});

function fakeFetch(opts: { offline?: boolean; body?: string } = {}) {
  const urls: string[] = [];
  const impl = (async (input: string | URL | Request) => {
    const url = String(input);
    urls.push(url);

    if (opts.offline) {
      throw new Error("offline");
    }

    if (url.includes("api.github.com")) {
      return new Response(JSON.stringify({ sha: SHA }));
    }

    return new Response(opts.body ?? FILTER);
  }) as typeof fetch;
  return { impl, urls };
}

function deps(
  fetcher: typeof fetch,
  now = () => 1_000_000,
): LootFilterSourceDeps {
  return {
    cacheDir: path.join(tmp, "cache"),
    bundledPath: path.join(tmp, "bundled.filter"),
    fetch: fetcher,
    now,
  };
}

describe("fonte do filtro", () => {
  it("online: baixa do GitHub e grava o cache", async () => {
    const fetcher = fakeFetch();
    const result = await getLootFilterSource(deps(fetcher.impl), "default");
    expect(result).toMatchObject({ origin: "github", sha: SHA, text: FILTER });
    expect(fs.existsSync(path.join(tmp, "cache", "default.filter"))).toBe(true);
    expect(fetcher.urls[1]).toBe(
      `https://raw.githubusercontent.com/NeverSinkDev/NeverSink-Filter-for-PoE2/${SHA}/NeverSink's%20filter%202%20-%200-SOFT.filter`,
    );
  });

  it("segunda chamada em menos de 6 h não faz requisição", async () => {
    const fetcher = fakeFetch();
    await getLootFilterSource(deps(fetcher.impl), "default");
    const callsBefore = fetcher.urls.length;
    const result = await getLootFilterSource(
      deps(fetcher.impl, () => 1_000_000 + HOUR),
      "default",
    );
    expect(result.origin).toBe("cache");
    expect(fetcher.urls.length).toBe(callsBefore);
  });

  it("offline com cache serve o cache", async () => {
    await getLootFilterSource(deps(fakeFetch().impl), "default");
    const result = await getLootFilterSource(
      deps(fakeFetch({ offline: true }).impl, () => 1_000_000 + 7 * HOUR),
      "default",
    );
    expect(result).toMatchObject({ origin: "cache", text: FILTER });
  });

  it("offline sem cache usa a cópia embutida", async () => {
    const result = await getLootFilterSource(
      deps(fakeFetch({ offline: true }).impl),
      "default",
    );
    expect(result).toMatchObject({ origin: "bundled", sha: null });
  });

  it("estilo sem cache offline cai no padrão", async () => {
    const result = await getLootFilterSource(
      deps(fakeFetch({ offline: true }).impl),
      "vaal",
    );
    expect(result).toMatchObject({
      origin: "bundled",
      style: "default",
      fellBackToDefault: true,
    });
  });

  it("monta a URL de estilo com a pasta e o nome corretos", async () => {
    const fetcher = fakeFetch();
    await getLootFilterSource(deps(fetcher.impl), "vaal");
    expect(decodeURIComponent(fetcher.urls[1])).toContain(
      `/${SHA}/(STYLE) VAAL/NeverSink's filter 2 - 0-SOFT (vaal) .filter`,
    );
  });

  it("download inválido não vai para o cache", async () => {
    const fetcher = fakeFetch({ body: "<html>erro</html>" });
    const result = await getLootFilterSource(deps(fetcher.impl), "default");
    expect(result.origin).toBe("bundled");
    expect(fs.existsSync(path.join(tmp, "cache", "default.filter"))).toBe(
      false,
    );
  });
});

describe("gravação do filtro", () => {
  it("grava em Documentos/My Games/Path of Exile 2", async () => {
    const savedPath = await writeLootFilter(tmp, "Meu Filtro", FILTER);
    expect(savedPath).toBe(
      path.join(tmp, "My Games", "Path of Exile 2", "Meu Filtro.filter"),
    );
    expect(fs.readFileSync(savedPath, "utf8")).toBe(FILTER);
  });

  it.each([
    ["../x", "a"],
    ["a/b", "a"],
    ["", "a"],
    ["   ", "a"],
    ["x".repeat(41), "a"],
    ["ok", "x".repeat(LOOT_FILTER_MAX_BYTES + 1)],
  ])("recusa nome %j", async (name, content) => {
    await expect(writeLootFilter(tmp, name, content)).rejects.toThrow();
  });

  // Acesso controlado a pastas: a pasta existe, mas o Windows nega o arquivo (Node vê ENOENT).
  it.each(["ENOENT", "EPERM", "EACCES", "EBADF"])(
    "%s com a pasta existindo vira `blocked`",
    async (code) => {
      const denied = () =>
        Promise.reject(Object.assign(new Error(code), { code }));
      await expect(
        writeLootFilter(tmp, "Meu Filtro", FILTER, denied),
      ).rejects.toThrow(/^blocked$/);
    },
  );

  it("outros erros de gravação passam adiante", async () => {
    const full = () =>
      Promise.reject(Object.assign(new Error("ENOSPC"), { code: "ENOSPC" }));
    await expect(
      writeLootFilter(tmp, "Meu Filtro", FILTER, full),
    ).rejects.toThrow("ENOSPC");
  });
});

function makeSounds() {
  const dir = path.join(tmp, "sounds");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "ec-01.mp3"), "a");
  fs.writeFileSync(path.join(dir, "top-unique.mp3"), "bb");
  fs.writeFileSync(path.join(dir, "notes.txt"), "x");
  fs.writeFileSync(path.join(dir, "evil.exe"), "x");
}

describe("sons próprios", () => {
  const target = () =>
    path.join(tmp, "My Games", "Path of Exile 2", "Overgrim");

  it("copia só ec-NN.mp3, top-*.mp3 e cat-*.mp3, e só o que mudou", async () => {
    makeSounds();
    fs.writeFileSync(path.join(tmp, "sounds", "cat-gear.mp3"), "ccc");
    const dirs = [path.join(tmp, "missing"), path.join(tmp, "sounds")];
    expect(await syncLootFilterSounds(tmp, dirs)).toBe(3);
    expect(fs.readdirSync(target()).sort()).toEqual([
      "cat-gear.mp3",
      "ec-01.mp3",
      "top-unique.mp3",
    ]);
    expect(await syncLootFilterSounds(tmp, dirs)).toBe(0);
    fs.writeFileSync(path.join(tmp, "sounds", "ec-01.mp3"), "changed");
    expect(await syncLootFilterSounds(tmp, dirs)).toBe(1);
  });

  it("copia o som trocado por outro do mesmo tamanho", async () => {
    const source = path.join(tmp, "sounds");
    fs.mkdirSync(source, { recursive: true });
    fs.writeFileSync(path.join(source, "ec-01.mp3"), "AAAA");
    await syncLootFilterSounds(tmp, [source]);
    fs.writeFileSync(path.join(source, "ec-01.mp3"), "BBBB");
    expect(await syncLootFilterSounds(tmp, [source])).toBe(1);
    expect(
      fs.readFileSync(
        path.join(lootFilterFolder(tmp), "Overgrim", "ec-01.mp3"),
        "utf8",
      ),
    ).toBe("BBBB");
  });

  it("sem pasta de sons, não faz nada", async () => {
    expect(await syncLootFilterSounds(tmp, [path.join(tmp, "nope")])).toBe(0);
    expect(fs.existsSync(target())).toBe(false);
  });

  it("reconhece o filtro que usa os sons", () => {
    expect(
      usesCustomSounds('\tCustomAlertSound "Overgrim/ec-02.mp3" 300'),
    ).toBe(true);
    expect(usesCustomSounds("\tPlayAlertSound 2 300")).toBe(false);
  });
});

describe("rotas HTTP", () => {
  const opened: string[] = [];

  async function start(filterDocumentsDir?: string): Promise<string> {
    server = createServer();
    addExtRoutes(server, {
      loadConfig: async () => null,
      documentsDir: () => tmp,
      openFolder: async (folder) => {
        opened.push(folder);
      },
      lootFilter: {
        documentsDir: filterDocumentsDir,
        cacheDir: path.join(tmp, "cache"),
        bundledPath: path.join(tmp, "bundled.filter"),
        soundDirs: [path.join(tmp, "sounds")],
        fetch: fakeFetch({ offline: true }).impl,
      },
    });
    await new Promise<void>((resolve) =>
      server!.listen(0, "127.0.0.1", resolve),
    );
    return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
  }

  const headers = {
    [EXT_CLIENT_HEADER]: "1",
    "content-type": "application/json",
  };

  it("source: 200 para estilo válido, 400 para inválido", async () => {
    const base = await start();
    const ok = await fetch(`${base}${LOOT_FILTER_SOURCE_ROUTE}?style=zen`, {
      headers,
    });
    expect(ok.status).toBe(200);
    expect((await ok.json()).origin).toBe("bundled");
    const bad = await fetch(`${base}${LOOT_FILTER_SOURCE_ROUTE}?style=../x`, {
      headers,
    });
    expect(bad.status).toBe(400);
  });

  it("write: 200 para nome válido, 400 para inválido", async () => {
    const base = await start();
    const post = (name: string) =>
      fetch(base + LOOT_FILTER_WRITE_ROUTE, {
        method: "POST",
        headers,
        body: JSON.stringify({ name, content: FILTER }),
      });
    const ok = await post("abc");
    expect(ok.status).toBe(200);
    expect(fs.existsSync((await ok.json()).path)).toBe(true);
    expect((await post("../abc")).status).toBe(400);
  });

  it("write: copia os sons só quando o filtro usa CustomAlertSound", async () => {
    makeSounds();
    const base = await start();
    const post = (content: string) =>
      fetch(base + LOOT_FILTER_WRITE_ROUTE, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "abc", content }),
      }).then((response) => response.json());
    expect((await post(FILTER)).soundsCopied).toBeUndefined();
    const withSound = `${FILTER}\tCustomAlertSound "Overgrim/ec-01.mp3" 300\n`;
    expect((await post(withSound)).soundsCopied).toBe(2);
    expect((await post(withSound)).soundsCopied).toBe(0);
  });

  it("usa os Documentos de teste para gravar e abrir o filtro e os sons", async () => {
    makeSounds();
    const docs = path.join(tmp, "perfil-dev", "Documents");
    const folder = lootFilterFolder(docs);
    const base = await start(docs);
    const post = (route: string, body?: object) =>
      fetch(base + route, {
        method: "POST",
        headers,
        body: body && JSON.stringify(body),
      });

    const written = await post(LOOT_FILTER_WRITE_ROUTE, {
      name: "abc",
      content: FILTER + '\tCustomAlertSound "Overgrim/ec-01.mp3" 300\n',
    });
    expect(written.status).toBe(200);
    expect(await written.json()).toEqual({
      path: path.join(folder, "abc.filter"),
      soundsCopied: 2,
    });
    expect(fs.existsSync(path.join(folder, "Overgrim", "ec-01.mp3"))).toBe(
      true,
    );
    expect(fs.existsSync(lootFilterFolder(tmp))).toBe(false);

    const openedFolder = await post(LOOT_FILTER_OPEN_FOLDER_ROUTE);
    expect(await openedFolder.json()).toEqual({ folder });
    expect(opened.at(-1)).toBe(folder);
  });

  it("open-folder: cria e abre a pasta do PoE2", async () => {
    const base = await start();
    const res = await fetch(base + LOOT_FILTER_OPEN_FOLDER_ROUTE, {
      method: "POST",
      headers,
    });
    const folder = path.join(tmp, "My Games", "Path of Exile 2");
    expect(res.status).toBe(200);
    expect(opened.at(-1)).toBe(folder);
    expect(fs.existsSync(folder)).toBe(true);
  });
});
