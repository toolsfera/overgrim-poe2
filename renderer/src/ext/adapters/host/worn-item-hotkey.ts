import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo da cópia que troca a peça na build carregada. */
export const WORN_ITEM_TARGET = "ext-worn-item";

/** Uma tecla copia o item uma vez, sem abrir janela nem tirar o foco do jogo. */
export function wornItemShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).wornItem;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: { type: "copy-item", target: WORN_ITEM_TARGET },
        },
      ]
    : [];
}
