import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo do evento que o overlay escuta. */
export const XP_EDIT_TARGET = "ext-xp-edit";

/** Põe o mouse na faixa de experiência, sem abrir o resto; a mesma tecla volta ao jogo. */
export function xpEditShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).xpEdit;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: {
            type: "trigger-event",
            target: XP_EDIT_TARGET,
            focusOverlay: true,
          },
        },
      ]
    : [];
}
