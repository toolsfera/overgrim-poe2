import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** Alvo da cópia que abre só a janela de preço, sem a build e o "Antes e depois". */
export const PRICE_ONLY_TARGET = "ext-price-only";

export function priceOnlyShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).priceOnly;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: {
            type: "copy-item",
            target: PRICE_ONLY_TARGET,
            focusOverlay: true,
          },
        },
      ]
    : [];
}
