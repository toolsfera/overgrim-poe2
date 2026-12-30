import { shallowRef } from "vue";
import type { UndoKind } from "./undo-messages";
import { defineExtStore } from "../stores/define-ext-store";

/** Avisos curtos no canto superior direito ("Configurações salvas" etc.). */
export type ToastSeverity = "success" | "info" | "warn" | "error";

export interface Toast {
  id: number;
  severity: ToastSeverity;
  summary: string;
  detail?: string;
  /** Devolve o que a ação tirou; o aviso ganha o botão "Desfazer". */
  undo?: () => void;
}

const DEFAULT_LIFE_MS = 3000;
const MAX_TOASTS = 4;

let nextId = 0;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
export const { toasts } = defineExtStore("toast", {
  scope: "session",
  state: () => ({ toasts: shallowRef<Toast[]>([]) }),
  onReset: () => {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }

    timers.clear();
  },
});

export function showToast(
  toast: Omit<Toast, "id" | "severity"> & {
    severity?: ToastSeverity;
    life?: number;
  },
): number {
  const { life = DEFAULT_LIFE_MS, severity = "success", ...rest } = toast;
  const id = ++nextId;
  const list = [...toasts.value, { id, severity, ...rest }];

  // Muitos de uma vez: some o mais antigo.
  for (const old of list.splice(0, Math.max(0, list.length - MAX_TOASTS))) {
    clearTimer(old.id);
  }

  toasts.value = list;
  timers.set(
    id,
    setTimeout(() => dismissToast(id), life),
  );
  return id;
}

/** Tempo para voltar atrás depois de tirar algo. */
export const UNDO_MS = 5000;

/**
 * Chame logo depois de tirar algo: por 5 segundos dá para voltar. Um de cada vez: o `restore`
 * devolve o estado de antes, e um mais velho passaria por cima do que veio depois.
 */
export function offerUndo(what: UndoKind, restore: () => void): void {
  for (const { id, undo } of toasts.value) {
    if (undo) {
      dismissToast(id);
    }
  }

  showToast({
    severity: "info",
    summary: `ext.undo.${what}`,
    undo: restore,
    life: UNDO_MS,
  });
}

export function dismissToast(id: number): void {
  clearTimer(id);
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** Para o relógio enquanto o mouse está em cima; volta a contar ao sair. */
export function pauseToast(id: number): void {
  clearTimer(id);
}
export function resumeToast(id: number, life = DEFAULT_LIFE_MS): void {
  if (!toasts.value.some((t) => t.id === id)) {
    return;
  }

  clearTimer(id);
  timers.set(
    id,
    setTimeout(() => dismissToast(id), life),
  );
}

function clearTimer(id: number) {
  const timer = timers.get(id);

  if (timer !== undefined) {
    clearTimeout(timer);
  }

  timers.delete(id);
}
