import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo da cópia que abre a janela "Antes e depois" (também é o tipo do widget). */
export const CRAFT_LOG_TARGET = "ext-craft-log";

/** Uma tecla copia o item uma vez e abre a janela, como o Ctrl+D e o Ctrl+E. */
export function craftLogShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).craftLog;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: {
            type: "copy-item",
            target: CRAFT_LOG_TARGET,
            focusOverlay: true,
          },
        },
      ]
    : [];
}
