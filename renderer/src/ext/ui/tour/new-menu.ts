import { nextTick } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { DOCKABLE_TYPES, isDockableType } from "../dock/dock-store";

/**
 * Instalação nova: o menu vem quase vazio, e não haveria o que mostrar. Põe nele as janelas do
 * addon, fechadas; quem já montou o menu fica com o seu.
 */
export async function fillNewMenu(wm: WidgetManager) {
  if (wm.widgets.value.some((widget) => isDockableType(widget.wmType))) {
    return;
  }

  for (const type of DOCKABLE_TYPES) {
    wm.create(type);
  }

  // Janela nova se mostra ao montar.
  await nextTick();

  for (const widget of wm.widgets.value) {
    if (isDockableType(widget.wmType)) {
      wm.hide(widget.wmId);
    }
  }

  await nextTick();
}
