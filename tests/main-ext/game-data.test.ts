import {
  appendFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  compareGameVersions,
  gameVersionFromExport,
  isGameDataFile,
  readManifest,
  type GameDataManifest,
} from "../../ipc/ext/game-data";
import { InstalledGame } from "../../main/src/ext/game-data/installed-game";
import { contentHash, GameDataStore } from "../../main/src/ext/game-data/store";

type Files = Record<string, string>;
const OLD: Files = {
  "reference/gems.json": '{"a":1}\n',
  "lore/lore.json": '{"l":1}\n',
};
const NEW: Files = { ...OLD, "reference/gems.json": '{"a":2}\n' };

function manifest(
  files: Files,
  builtAt: string,
  game = "1.0.0c",
): GameDataManifest {
  return {
    schema: 1,
    game,
    export: "1.0.0.5.3",
    builtAt,
    changes: [{ pt: "Gemas novas", en: "New gems" }],
    files: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [
        path,
        { sha256: contentHash(text), size: Buffer.byteLength(text) },
      ]),
    ),
  };
}

const DAY1 = "2026-12-23T10:00:00.000Z";
const DAY2 = "2026-12-24T10:00:00.000Z";
const DAY3 = "2026-12-25T10:00:00.000Z";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "ext-data-"));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function bundle(files: Files, builtAt: string) {
  const all = {
    ...files,
    "manifest.json": JSON.stringify(manifest(files, builtAt)),
  };

  for (const [path, text] of Object.entries(all)) {
    await mkdir(dirname(join(root, "app", path)), { recursive: true });
    await writeFile(join(root, "app", path), text);
  }
}

/** Um servidor de mentira; `asked` guarda o que foi pedido. */
function store(remote: Files | null, asked: string[] = []) {
  return new GameDataStore({
    dir: join(root, "user"),
    bundledDir: join(root, "app"),
    baseUrl: "https://dados.test/data",
    fetch: (async (url: string) => {
      const path = url.replace("https://dados.test/data/", "");
      asked.push(path);
      const body = remote?.[path];
      return body === undefined
        ? new Response("", { status: 404 })
        : new Response(body);
    }) as unknown as typeof fetch,
  });
}

const published = (files: Files, builtAt = DAY2, game = "1.0.0d"): Files => ({
  ...files,
  "manifest.json": JSON.stringify(manifest(files, builtAt, game)),
});
const GEMS = "/ext-data/reference/gems.json";

describe("dados do jogo sem reinstalar", () => {
  it("baixa só o que mudou e troca ao aplicar", async () => {
    await bundle(OLD, DAY1);
    const asked: string[] = [];
    const data = store(published(NEW), asked);
    await data.start();
    await data.check();
    expect(asked).toEqual(["manifest.json", "reference/gems.json"]);
    expect(data.status()).toMatchObject({
      using: { game: "1.0.0c" },
      ready: { game: "1.0.0d" },
      error: null,
    });
    expect(data.resolve(GEMS)).toBeNull();
    await data.apply();
    expect(await readFile(data.resolve(GEMS)!, "utf8")).toBe('{"a":2}\n');
    expect(data.resolve("/ext-data/lore/lore.json")).toBeNull();
    expect(data.status().using.game).toBe("1.0.0d");
  });

  it("o que ficou pronto entra em uso na próxima abertura", async () => {
    await bundle(OLD, DAY1);
    const first = store(published(NEW));
    await first.start();
    await first.check();
    const second = store(null);
    await second.start();
    expect(second.status()).toMatchObject({
      using: { game: "1.0.0d" },
      ready: null,
    });
  });

  it("app instalado depois, com dados mais novos, vence o baixado", async () => {
    await bundle(OLD, DAY1);
    const before = store(published(NEW));
    await before.start();
    await before.check();
    await before.apply();
    await bundle(OLD, DAY3);
    const after = store(null);
    await after.start();
    expect(after.resolve(GEMS)).toBeNull();
    expect(after.status().using.builtAt).toBe(DAY3);
  });

  it("arquivo guardado que estragou volta para o do app", async () => {
    await bundle(OLD, DAY1);
    const data = store(published(NEW));
    await data.start();
    await data.check();
    await data.apply();
    await writeFile(data.resolve(GEMS)!, '{"a":3}');
    const again = store(null);
    await again.start();
    expect(again.resolve(GEMS)).toBeNull();
  });

  it.each([
    ["hash errado", { ...published(NEW), "reference/gems.json": '{"a":9}\n' }],
    [
      "arquivo grande",
      { ...published(NEW), "reference/gems.json": "x".repeat(99) },
    ],
    ["arquivo faltando", { "manifest.json": published(NEW)["manifest.json"] }],
    ["manifesto que não é JSON", { "manifest.json": "<html>" }],
    ["repositório fechado", null],
  ])("recusa %s sem mexer no que está em uso", async (_, remote) => {
    await bundle(OLD, DAY1);
    const data = store(remote);
    await data.start();
    await data.check();
    expect(data.status()).toMatchObject({
      using: { builtAt: DAY1 },
      ready: null,
    });
    expect(data.status().error).toBeTruthy();
  });

  it("formato de uma versão mais nova do app: não baixa e pede para atualizar", async () => {
    await bundle(OLD, DAY1);
    const files = published(NEW);
    const next = { ...JSON.parse(files["manifest.json"]), schema: 2 };
    const asked: string[] = [];
    const data = store(
      { ...files, "manifest.json": JSON.stringify(next) },
      asked,
    );
    await data.start();
    await data.check();
    expect(asked).toEqual(["manifest.json"]);
    expect(data.status()).toMatchObject({
      using: { builtAt: DAY1 },
      ready: null,
      needsApp: true,
      error: null,
    });
  });

  it("dado mais velho não é baixado", async () => {
    await bundle(NEW, DAY2);
    const data = store(published(OLD, DAY1));
    await data.start();
    await data.check();
    expect(data.status()).toMatchObject({ ready: null, error: null });
  });

  it("não serve nada fora da lista", async () => {
    await bundle(OLD, DAY1);
    const data = store(published(NEW));
    await data.start();
    await data.check();
    await data.apply();

    for (const path of [
      "/ext-data/../main.js",
      "/ext-data/pob-engine/host.lua",
      "/ext-data/outro/x.json",
      "/index.html",
    ]) {
      expect(data.resolve(path)).toBeNull();
    }
  });
});

describe("manifesto", () => {
  it("só aceita JSON em pasta simples", () => {
    expect(isGameDataFile("reference/gem-names.pt.json")).toBe(true);

    for (const bad of [
      "../x.json",
      "a/../x.json",
      "a/..json",
      "/a/x.json",
      "a\\x.json",
      "pob-engine/host.lua",
      "manifest.json",
      "a/x.json.js",
    ]) {
      expect(isGameDataFile(bad)).toBe(false);
    }
  });
  it("recusa outro formato e tamanho absurdo", () => {
    const good = manifest(OLD, DAY1);
    expect(readManifest(good)).toEqual(good);
    expect(readManifest({ ...good, schema: 2 })).toBeNull();
    expect(readManifest({ ...good, files: {} })).toBeNull();
    expect(
      readManifest({
        ...good,
        files: { "a/b.json": { sha256: contentHash(""), size: 5e6 } },
      }),
    ).toBeNull();
  });
});

describe("versão do jogo", () => {
  it("compara pela letra do hotfix", () => {
    expect(compareGameVersions("1.0.0d", "1.0.0c")).toBeGreaterThan(0);
    expect(compareGameVersions("1.0.0", "1.0.0b")).toBeLessThan(0);
    expect(compareGameVersions("1.1.0", "1.0.0c")).toBeGreaterThan(0);
    expect(compareGameVersions("1.0.0c", "1.0.0c")).toBe(0);
    expect(compareGameVersions("teste", "1.0.0c")).toBe(0);
  });
  it("sai da versão do RePoE por um par conhecido", () => {
    const known = { game: "1.0.0c", export: "1.0.0.5.3" };
    expect(gameVersionFromExport("1.0.0.5.4", known)).toBe("1.0.0c");
    expect(gameVersionFromExport("1.0.0.6", known)).toBe("1.0.0d");
    expect(gameVersionFromExport("1.0.0.4.3", known)).toBe("1.0.0b");
    expect(gameVersionFromExport("1.1.0.1", known)).toBe("1.1.0");
  });
  it("vem da última vez que o jogo abriu", async () => {
    const clientLog = join(root, "Client.txt");
    const line = (version: string) =>
      `2026/12/23 07:25:10 529171 a1 [INFO Client 1] [HTTP2] User agent: PoE poe2_production/tags/${version} Windows x64\r\n`;
    const config = { readClientLog: true, clientLog };
    const game = new InstalledGame();
    await writeFile(clientLog, line("1.0.0b") + line("1.0.0c"));
    expect(await game.read(config)).toBe("1.0.0c");
    await appendFile(clientLog, "x\r\n".repeat(900_000));
    expect(await new InstalledGame().read(config)).toBe("1.0.0c");
    expect(await game.read(config)).toBe("1.0.0c");
    await appendFile(clientLog, line("1.0.0d"));
    expect(await game.read(config)).toBe("1.0.0d");
    expect(await game.read({ ...config, readClientLog: false })).toBeNull();
  });
});
