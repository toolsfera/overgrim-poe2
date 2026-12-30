import { reactive } from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import {
  supportsSignature,
  type DoneSwap,
} from "../../core/build-checker/gem-swaps";
import { supportIdOf } from "../../core/build-checker/guide-hints";
import { offerUndo, UNDO_MS } from "../toast/toast-store";
import { selectedBuild, selectedBuildKey } from "./selected-build";
import { defineExtStore } from "../stores/define-ext-store";

/** "Já troquei": as trocas de gemas feitas no jogo, de cada build, até o PoB trazer dados novos. */
const stored = useToolStorage<Record<string, DoneSwap[]>>("gem-swaps", {});

function isSwap(value: unknown): value is DoneSwap {
  const partial = value as Partial<DoneSwap> | null;
  return (
    typeof partial?.skill === "string" &&
    typeof partial.at === "number" &&
    typeof partial.pob === "string"
  );
}

export function doneSwapsOf(key: string): DoneSwap[] {
  const list: unknown = stored.value?.[key];
  return Array.isArray(list) ? list.filter(isSwap) : [];
}

function save(key: string, swaps: DoneSwap[]) {
  const next = { ...stored.value, [key]: swaps };

  if (!swaps.length) {
    Reflect.deleteProperty(next, key);
  }

  stored.value = next;
}

export interface SwapMark {
  skill: string;
  put?: string;
  take?: string;
}

function markSwap({ skill, put, take }: SwapMark): void {
  const build = selectedBuild.value;
  const key = selectedBuildKey.value;

  if (!build || !key) {
    return;
  }

  const id = put && supportIdOf(put, build.guideGems ?? [], build.character);

  if (put && !id) {
    return;
  }

  save(key, [
    // As que já não valem saem junto.
    ...build.swaps,
    {
      skill,
      take,
      put: put && id ? { id, name: put } : undefined,
      at: Date.now(),
      pob: supportsSignature(build.pobSkills, skill),
    },
  ]);
}

/**
 * Marcadas há menos de 5 segundos. A linha continua no lugar, com "Desfazer" onde estava o
 * quadradinho: se ela sumisse na hora, a lista subiria e o próximo clique cairia em outra troca.
 */
const { pending } = defineExtStore("gem-swaps", {
  scope: "session",
  state: () => ({
    pending: reactive(
      new Map<
        string,
        { commit: () => void; timer: ReturnType<typeof setTimeout> }
      >(),
    ),
  }),
  onReset: () => {
    for (const { timer } of pending.values()) {
      clearTimeout(timer);
    }
  },
  stored: ["gem-swaps"],
});
const idOf = ({ skill, put, take }: SwapMark) =>
  JSON.stringify([selectedBuildKey.value, skill, put, take]);
export const isSwapPending = (mark: SwapMark) => pending.has(idOf(mark));

/** Marca como trocada, ou volta atrás se ainda der tempo. */
export function toggleSwap(mark: SwapMark): void {
  const id = idOf(mark);
  const waiting = pending.get(id);

  if (waiting) {
    clearTimeout(waiting.timer);
    pending.delete(id);
    return;
  }

  const key = selectedBuildKey.value;
  const commit = () => {
    pending.delete(id);

    // Trocou de build nesse meio tempo: a marca era da outra.
    if (selectedBuildKey.value === key) {
      markSwap(mark);
    }
  };
  pending.set(id, { commit, timer: setTimeout(commit, UNDO_MS) });
}

// Fechar o app antes dos 5 segundos não perde o que foi marcado.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const { commit } of [...pending.values()]) {
      commit();
    }
  });
}

/** Tira uma troca já marcada: ela volta para a lista do que fazer. */
export function undoSwap(key: string, time: number): void {
  const before = doneSwapsOf(key);
  save(
    key,
    before.filter((swap) => swap.at !== time),
  );
  offerUndo("swap_undone", () => save(key, before));
}
