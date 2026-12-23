import { effectScope, watch, type Ref } from "vue";
import { useStorage } from "@vueuse/core";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { TOOL_STORAGE_ROUTE, type ToolStorageKey } from "@ipc/ext/tool-storage";

const state = new Map<ToolStorageKey, Ref<unknown>>();
const ready = new Map<ToolStorageKey, Promise<void>>();
const scope = effectScope(true);

function canUseHostStorage(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof fetch === "function" &&
    /^https?:$/i.test(window.location?.protocol ?? "")
  );
}

/** Aguarda a leitura inicial do arquivo do perfil (ou resolve já fora de HTTP). */
export function toolStorageReady(key: ToolStorageKey): Promise<void> {
  return ready.get(key) ?? Promise.resolve();
}

/** O arquivo do perfil continua acessível quando muda a porta local do Electron. */
export function useToolStorage<T>(
  key: ToolStorageKey,
  defaultValue: T,
): Ref<T> {
  const existing = state.get(key);
  if (existing) return existing as Ref<T>;

  const value = scope.run(() => {
    const local = useStorage<T>(`poe2-addon:${key}`, defaultValue);
    if (!canUseHostStorage()) {
      ready.set(key, Promise.resolve());
      return local;
    }

    const url = `${TOOL_STORAGE_ROUTE}${key}`;
    const headers = { [EXT_CLIENT_HEADER]: "1" };
    let hydrated = false;
    let applying = false;
    let dirty = false;
    let latest: string | undefined;
    let writing = false;

    async function flush() {
      if (writing) return;
      writing = true;
      try {
        while (latest !== undefined) {
          const body = latest;
          latest = undefined;
          const response = await fetch(url, {
            method: "PUT",
            headers: { ...headers, "content-type": "application/json" },
            body,
            keepalive: body.length <= 15_000,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
        }
      } catch (error) {
        console.warn("Tool state kept in local storage", key, error);
      } finally {
        writing = false;
      }
    }

    function save() {
      latest = JSON.stringify(local.value);
      flush();
    }

    watch(
      local,
      () => {
        if (applying) return;
        dirty = true;
        if (hydrated) save();
      },
      { deep: true, flush: "sync" },
    );

    const hasLocalState =
      JSON.stringify(local.value) !== JSON.stringify(defaultValue);
    const load = fetch(url, { headers })
      .then(async (response) => {
        if (response.status === 404) {
          dirty ||= hasLocalState;
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as { value: T };
        if (!dirty) {
          applying = true;
          try {
            local.value = data.value;
          } finally {
            applying = false;
          }
        }
      })
      .catch((error: unknown) => {
        console.warn("Tool state read from local storage", key, error);
      })
      .finally(() => {
        hydrated = true;
        if (dirty) save();
      });
    ready.set(key, load);
    return local;
  })!;

  state.set(key, value);
  return value;
}
