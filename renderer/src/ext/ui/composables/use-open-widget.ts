import { inject } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { activeDockId, isWidgetDocked } from "../dock/dock-store";

/**
 * Abre (ou cria, se não houver) a janela de um widget do addon pelo tipo, e a
 * traz para a frente. Fora do overlay (vitrine) não há gerenciador: devolve null.
 */
export function useOpenWidget(): ((type: string) => void) | null {
  const wm = inject<WidgetManager | null>("wm", null);

  if (!wm) {
    return null;
  }

  return (type: string) => {
    const existing = wm.widgets.value.find((widget) => widget.wmType === type);

    if (!existing) {
      // O widget novo se mostra sozinho quando inicializa.
      wm.create(type);
      return;
    }

    wm.show(existing.wmId);
    wm.bringToTop(existing.wmId);

    // Já aberta como aba do painel: trazer para a frente não basta, a aba tem que virar a ativa.
    if (isWidgetDocked(existing)) {
      activeDockId.value = existing.wmId;
    }
  };
}
