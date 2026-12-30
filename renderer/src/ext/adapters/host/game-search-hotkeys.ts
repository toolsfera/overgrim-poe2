import type { ShortcutAction } from "@ipc/types";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../ee2-config/addon-settings";

/**
 * Atalhos das buscas do jogo salvas, no formato que o EE2 manda para o processo
 * main: a mesma ação `stash-search` dos atalhos do widget de busca da stash.
 */
export function gameSearchShortcuts(config: Config): ShortcutAction[] {
  const { gameSearch } = getAddonSettings(config);

  if (!gameSearch.hotkeysEnabled) {
    return [];
  }

  return gameSearch.saved.flatMap((search) =>
    search.hotkey
      ? [
          {
            shortcut: search.hotkey,
            action: { type: "stash-search", text: search.text },
          },
        ]
      : [],
  );
}
