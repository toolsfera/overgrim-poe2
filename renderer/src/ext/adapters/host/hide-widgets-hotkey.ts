import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo do evento que o overlay escuta. */
export const HIDE_WIDGETS_TARGET = "ext-hide-widgets";

/** Avisa o overlay para esconder ou mostrar os widgets, sem tirar o foco do jogo. */
export function hideWidgetsShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).hideWidgets;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          keepModKeys: true,
          action: { type: "trigger-event", target: HIDE_WIDGETS_TARGET },
        },
      ]
    : [];
}
