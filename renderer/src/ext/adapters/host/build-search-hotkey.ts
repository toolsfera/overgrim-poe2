import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

export const BUILD_SEARCH_TARGET = "ext-build-search";

/** A tecla só avisa o overlay: o texto da busca depende da build carregada na hora. */
export function buildSearchShortcuts(config: Config): ShortcutAction[] {
  const { hotkey } = getAddonSettings(config).buildSearch;
  return hotkey
    ? [
        {
          shortcut: hotkey,
          action: { type: "trigger-event", target: BUILD_SEARCH_TARGET },
        },
      ]
    : [];
}
