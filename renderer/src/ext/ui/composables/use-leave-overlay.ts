import { inject, watch } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";

/**
 * Roda quando a pessoa volta ao jogo. O Esc é tratado no processo principal e nunca chega aqui
 * como tecla: diálogo que não usar isto continua aberto na próxima vez.
 */
export function useLeaveOverlay(leave: () => void): void {
  const wm = inject<WidgetManager | null>("wm", null);

  if (!wm) {
    return;
  }

  watch(wm.active, (active) => {
    if (!active) {
      leave();
    }
  });
}
