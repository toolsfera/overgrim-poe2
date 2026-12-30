import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TOOL_STORAGE_ROUTE } from "@ipc/ext/tool-storage";
import { openProfileStorage } from "./profile-storage";

let files: Record<string, string>;
let failing: string[];
let local: Map<string, string>;

beforeEach(() => {
  files = {};
  failing = [];
  local = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => local.get(name) ?? null,
    setItem: (name: string, value: string) => local.set(name, value),
  });
  vi.stubGlobal("fetch", (url: string, init: RequestInit = {}) => {
    const key = url.slice(TOOL_STORAGE_ROUTE.length);

    if (failing.includes(key)) {
      return Promise.resolve(new Response("", { status: 500 }));
    }

    if (init.method === "PUT") {
      files[key] = init.body as string;
      return Promise.resolve(new Response(null, { status: 204 }));
    }

    return Promise.resolve(
      files[key] === undefined
        ? new Response(null, { status: 204 })
        : new Response(`{"value":${files[key]}}`),
    );
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("o progresso continua numa porta nova, sem nada no localStorage", async () => {
  const before = await openProfileStorage();
  before.setItem("overgrim:campaign-taken", '{"Ana":["a"]}');
  before.setItem("overgrim:campaign-taken", '{"Ana":["a","b"]}');
  await vi.waitFor(() =>
    expect(files["campaign-taken"]).toBe('{"Ana":["a","b"]}'),
  );
  local.clear();
  const after = await openProfileStorage();
  expect(after.getItem("overgrim:campaign-taken")).toBe('{"Ana":["a","b"]}');
});

it("sem arquivo, aproveita o que estava no localStorage e já grava", async () => {
  local.set("overgrim:endgame", '{"Ana":{}}');
  const storage = await openProfileStorage();
  expect(storage.getItem("overgrim:endgame")).toBe('{"Ana":{}}');
  await vi.waitFor(() => expect(files.endgame).toBe('{"Ana":{}}'));
});

it("valor antigo em texto puro vira JSON antes de ir para o arquivo", async () => {
  local.set("overgrim:lore-depth", "full");
  const storage = await openProfileStorage();
  expect(storage.getItem("overgrim:lore-depth")).toBe('"full"');
  await vi.waitFor(() => expect(files["lore-depth"]).toBe('"full"'));
});

it("arquivo que não deu para ler nunca é sobrescrito", async () => {
  files.endgame = '{"Ana":{"done":["x"]}}';
  failing = ["endgame"];
  const storage = await openProfileStorage();
  failing = [];
  storage.setItem("overgrim:endgame", "{}");
  await Promise.resolve();
  expect(files.endgame).toBe('{"Ana":{"done":["x"]}}');
  expect(storage.getItem("overgrim:endgame")).toBe("{}");
});

it("a janela de configurações lê o progresso, mas não grava por cima", async () => {
  files["campaign-taken"] = '{"Ana":["a"]}';
  const storage = await openProfileStorage(["feedback-draft"]);
  storage.setItem("overgrim:campaign-taken", "{}");
  storage.setItem("overgrim:feedback-draft", '{"message":"oi"}');
  await vi.waitFor(() =>
    expect(files["feedback-draft"]).toBe('{"message":"oi"}'),
  );
  expect(files["campaign-taken"]).toBe('{"Ana":["a"]}');
});
