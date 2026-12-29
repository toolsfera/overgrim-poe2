import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { TOOL_STORAGE_ROUTE } from "@ipc/ext/tool-storage";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function stubHttpWindow(storage: Storage) {
  vi.stubGlobal("window", {
    location: { protocol: "http:" },
    localStorage: storage,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal("localStorage", storage);
  vi.doMock("@vueuse/core", () => ({
    useStorage<T>(key: string, defaultValue: T) {
      const raw = storage.getItem(key);
      return ref<T>(raw ? (JSON.parse(raw) as T) : defaultValue);
    },
  }));
}

async function flushMicrotasks() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
  }
}

describe("useToolStorage", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.doUnmock("@vueuse/core");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("não chama fetch fora de HTTP e resolve toolStorageReady imediatamente", async () => {
    const fetchMock = vi.fn();
    const warnMock = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetchMock);

    const { toolStorageReady, useToolStorage } = await import("./tool-storage");
    const state = useToolStorage("craft-active", "default");
    await toolStorageReady("craft-active");

    expect(state.value).toBe("default");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(warnMock).not.toHaveBeenCalled();
  });

  it("hidrata dados do servidor sem disparar PUT redundante", async () => {
    const storage = createMemoryStorage();
    stubHttpWindow(storage);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: ["from-server"] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { toolStorageReady, useToolStorage } = await import("./tool-storage");
    const state = useToolStorage<string[]>("craft-recipes", []);
    await toolStorageReady("craft-recipes");
    await flushMicrotasks();

    expect(state.value).toEqual(["from-server"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${TOOL_STORAGE_ROUTE}craft-recipes`,
      {
        headers: { [EXT_CLIENT_HEADER]: "1" },
      },
    );
  });

  it("migra estado local não-padrão para o servidor quando ainda não há arquivo", async () => {
    const storage = createMemoryStorage();
    storage.setItem(
      "overgrim:exchange-favorites",
      JSON.stringify([["exalted", "divine"]]),
    );
    stubHttpWindow(storage);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const { toolStorageReady, useToolStorage } = await import("./tool-storage");
    useToolStorage<[string, string][]>("exchange-favorites", []);
    await toolStorageReady("exchange-favorites");
    await flushMicrotasks();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${TOOL_STORAGE_ROUTE}exchange-favorites`,
      expect.objectContaining({
        method: "PUT",
        headers: {
          [EXT_CLIENT_HEADER]: "1",
          "content-type": "application/json",
        },
        body: JSON.stringify([["exalted", "divine"]]),
        keepalive: true,
      }),
    );
  });

  it("envia PUT com cabeçalho do app e JSON ao alterar o valor", async () => {
    const storage = createMemoryStorage();
    stubHttpWindow(storage);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ value: "initial" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const { toolStorageReady, useToolStorage } = await import("./tool-storage");
    const state = useToolStorage("craft-active", "");
    await toolStorageReady("craft-active");
    await flushMicrotasks();

    state.value = "recipe-2";
    await flushMicrotasks();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${TOOL_STORAGE_ROUTE}craft-active`,
      expect.objectContaining({
        method: "PUT",
        headers: {
          [EXT_CLIENT_HEADER]: "1",
          "content-type": "application/json",
        },
        body: JSON.stringify("recipe-2"),
        keepalive: true,
      }),
    );
  });
});
