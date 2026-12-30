import { isReactive, isRef, toRaw, type Ref } from "vue";
import type { ToolStorageKey } from "@ipc/ext/tool-storage";

/**
 * Quando o estado deixa de valer. `character`, `league` e `build` são zerados sozinhos na troca
 * (`store-context.ts`); `session` e `app` só pelos testes.
 */
export type ExtStoreScope =
  "character" | "league" | "build" | "session" | "app";

type StoreState = Record<string, Ref | object>;

interface StoreOptions<S extends StoreState> {
  scope: ExtStoreScope;
  /** Só estado temporário, em `ref` ou `reactive`. Roda de novo a cada reset: não pode ter efeito. */
  state: () => S;
  /** O que não é estado do Vue: relógios, variáveis do módulo. Roda antes, ainda com o estado antigo. */
  onReset?: () => void;
  /** Arquivos do perfil que a store usa. São do jogador: o reset nunca mexe neles. */
  stored?: readonly ToolStorageKey[];
}

interface StoreEntry {
  scope: ExtStoreScope;
  stored: readonly ToolStorageKey[];
  reset: () => void;
  snapshot: () => Record<string, unknown>;
}

export interface ExtStoreInfo {
  id: string;
  scope: ExtStoreScope;
  stored: readonly ToolStorageKey[];
  state: Record<string, unknown>;
}

const stores = new Map<string, StoreEntry>();

/** Registra a store e devolve o estado dela, que é sempre o mesmo objeto. */
export function defineExtStore<S extends StoreState>(
  id: string,
  { scope, state, onReset, stored = [] }: StoreOptions<S>,
): S {
  const live = state();

  stores.set(id, {
    scope,
    stored,
    reset: () => {
      onReset?.();
      const initial = state();

      for (const key of Object.keys(live)) {
        restore(live[key], initial[key]);
      }
    },
    snapshot: () =>
      Object.fromEntries(
        Object.entries(live).map(([key, value]) => [
          key,
          isRef(value) ? value.value : value,
        ]),
      ),
  });

  return live;
}

/** Volta ao estado inicial sem trocar os objetos: quem já os usa continua ligado. */
export function resetExtStores(scope: ExtStoreScope | "all"): void {
  for (const store of stores.values()) {
    if (scope === "all" || store.scope === scope) {
      store.reset();
    }
  }
}

/** Só leitura, para a aba Desenvolvedor. */
export function listExtStores(): ExtStoreInfo[] {
  return [...stores]
    .map(([id, { scope, stored, snapshot }]) => ({
      id,
      scope,
      stored,
      state: snapshot(),
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

function restore(current: Ref | object, initial: Ref | object): void {
  if (isRef(current)) {
    current.value = (initial as Ref).value;
    return;
  }

  if (!isReactive(current)) {
    throw new Error("defineExtStore: o estado precisa ser ref ou reactive");
  }

  if (current instanceof Map) {
    current.clear();

    for (const [key, value] of initial as Map<unknown, unknown>) {
      current.set(key, value);
    }

    return;
  }

  for (const key of Object.keys(current)) {
    if (!(key in initial)) {
      Reflect.deleteProperty(current, key);
    }
  }

  Object.assign(current, toRaw(initial));
}
