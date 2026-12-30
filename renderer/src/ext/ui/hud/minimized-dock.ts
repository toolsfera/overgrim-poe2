import { computed, ref } from "vue";

export const PILL_HEIGHT = 28;
export const PILL_GAP = 6;
const TRAY_PAD_X = 5;
const TRAY_PAD_Y = 1;
const TRAY_TOP = 10;
const TRAY_RIGHT = 12;

export interface MinimizedEntry {
  id: string;
  width: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MinimizedDockLayout {
  tray: Rect;
  slots: Record<string, Rect>;
}

/**
 * Calcula o retângulo reservado em linha no canto superior direito
 * para estacionar lado a lado os widgets fixos ocultos no jogo.
 */
export function computeMinimizedDock(
  entries: readonly MinimizedEntry[],
  screen: { width: number; height: number },
): MinimizedDockLayout | null {
  if (!entries.length || screen.width <= 0 || screen.height <= 0) {
    return null;
  }

  const innerW =
    entries.reduce((sum, entry) => sum + entry.width, 0) +
    PILL_GAP * (entries.length - 1);
  const trayW = innerW + TRAY_PAD_X * 2;
  const trayH = PILL_HEIGHT + TRAY_PAD_Y * 2;

  const trayLeft = Math.max(8, screen.width - trayW - TRAY_RIGHT);
  const trayTop = TRAY_TOP;

  const slots: Record<string, Rect> = {};
  let posX = trayLeft + TRAY_PAD_X;
  const posY = trayTop + TRAY_PAD_Y;

  for (const entry of entries) {
    slots[entry.id] = {
      left: posX,
      top: posY,
      width: entry.width,
      height: PILL_HEIGHT,
    };
    posX += entry.width + PILL_GAP;
  }

  return {
    tray: { left: trayLeft, top: trayTop, width: trayW, height: trayH },
    slots,
  };
}

const minimizedEntries = ref<MinimizedEntry[]>([]);

/** Chave reativa usada pelos widgets para reposicionar quando alguém entra ou sai da fila. */
export const minimizedSignature = computed(() =>
  minimizedEntries.value.map((entry) => `${entry.id}:${entry.width}`).join("|"),
);

export function setMinimizedWidget(
  id: string,
  active: boolean,
  width: number,
): void {
  const index = minimizedEntries.value.findIndex((entry) => entry.id === id);

  if (active) {
    if (index >= 0) {
      if (minimizedEntries.value[index].width === width) {
        return;
      }

      const next = [...minimizedEntries.value];
      next[index] = { id, width };
      minimizedEntries.value = next;
    } else {
      minimizedEntries.value = [...minimizedEntries.value, { id, width }];
    }
  } else if (index >= 0) {
    minimizedEntries.value = minimizedEntries.value.filter(
      (entry) => entry.id !== id,
    );
  }
}

export function clearMinimizedWidgets(): void {
  minimizedEntries.value = [];
}

export function minimizedDockLayout(screen: {
  width: number;
  height: number;
}): MinimizedDockLayout | null {
  return computeMinimizedDock(minimizedEntries.value, screen);
}

export function minimizedSlotFor(
  id: string,
  screen: { width: number; height: number },
): Rect | null {
  return minimizedDockLayout(screen)?.slots[id] ?? null;
}
