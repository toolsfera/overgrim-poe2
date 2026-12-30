import type { Result } from "neverthrow";
import { computed, ref, shallowRef, type Ref } from "vue";

export type AsyncStatus = "loading" | "error" | "empty" | "ready";

export interface AsyncState<T> {
  data: Readonly<Ref<T>>;
  /** O motivo da última falha, já em texto. */
  error: Readonly<Ref<string | null>>;
  status: Readonly<Ref<AsyncStatus>>;
  /** Carrega só na primeira vez: várias janelas podem chamar. */
  start: () => void;
  /** Carrega de novo. O que já está na tela fica até a resposta chegar. */
  retry: () => Promise<void>;
}

/**
 * Dados que vêm de fora, com espera, falha e nova tentativa. Pode ficar no módulo, valendo para todas
 * as janelas. Quem desenha a espera e a falha é o `AppAsyncState`.
 */
export function useAsyncState<T>(
  load: () => Promise<Result<T, string>>,
  initial: T,
  isEmpty: (value: T) => boolean = () => false,
): AsyncState<T> {
  const data = shallowRef(initial) as Ref<T>;
  const error = ref<string | null>(null);
  const pending = ref(true);
  let started = false;
  let latest = 0;

  const status = computed<AsyncStatus>(() => {
    if (pending.value) {
      return "loading";
    }

    if (error.value !== null) {
      return "error";
    }

    return isEmpty(data.value) ? "empty" : "ready";
  });

  async function retry() {
    started = true;
    latest += 1;
    const request = latest;
    pending.value = true;

    let failure: string | null = null;
    let value: T | undefined;

    try {
      const result = await load();

      if (result.isOk()) {
        value = result.value;
      } else {
        failure = result.error;
      }
    } catch (thrown) {
      failure = String(thrown);
    }

    // Uma tentativa mais nova já está a caminho: esta resposta não vale mais.
    if (request !== latest) {
      return;
    }

    if (failure === null) {
      data.value = value as T;
    }

    error.value = failure;
    pending.value = false;
  }

  function start() {
    if (!started) {
      retry().catch(() => undefined);
    }
  }

  return { data, error, status, start, retry };
}
