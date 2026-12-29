import { effectScope, watch, type Ref } from "vue";
import { useStorage } from "@vueuse/core";
import type { ToolStorageKey } from "@ipc/ext/tool-storage";
import { readToolFile, toolFileWriter } from "./tool-file";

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

  if (existing) {
    return existing as Ref<T>;
  }

  const value = scope.run(() => {
    const local = useStorage<T>(`overgrim:${key}`, defaultValue);

    if (!canUseHostStorage()) {
      ready.set(key, Promise.resolve());
      return local;
    }

    const write = toolFileWriter(key);
    let hydrated = false;
    let applying = false;
    let dirty = false;

    function save() {
      write(JSON.stringify(local.value));
    }

    watch(
      local,
      () => {
        if (applying) {
          return;
        }

        dirty = true;

        if (hydrated) {
          save();
        }
      },
      { deep: true, flush: "sync" },
    );

    const hasLocalState =
      JSON.stringify(local.value) !== JSON.stringify(defaultValue);
    const load = readToolFile(key)
      .then((file) => {
        if (!file) {
          dirty ||= hasLocalState;
          return;
        }

        if (!dirty) {
          applying = true;

          try {
            local.value = file.value as T;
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

        if (dirty) {
          save();
        }
      });
    ready.set(key, load);
    return local;
  })!;

  state.set(key, value);
  return value;
}
