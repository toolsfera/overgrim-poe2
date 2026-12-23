import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo do evento que a janela de busca geral escuta. */
export const LOOKUP_EVENT_TARGET = "ext-lookup";

/**
 * Atalho da busca geral: foca o overlay e avisa a janela "Consulta" pela ação
 * `trigger-event` do EE2 (com o `focusOverlay` que o addon acrescentou).
 */
export function lookupShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).lookup;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: {
            type: "trigger-event",
            target: LOOKUP_EVENT_TARGET,
            focusOverlay: true,
          },
        },
      ]
    : [];
}
