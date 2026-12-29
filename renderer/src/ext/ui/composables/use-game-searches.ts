import { computed } from "vue";
import {
  AppConfig,
  pushHostConfig,
  saveConfig,
} from "../../adapters/ee2/config";
import type { GameSearchSettings } from "../../core/settings/addon-settings";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";

/**
 * Buscas do jogo salvas, guardadas na config do EE2 (chave `ext`). Cada mudança
 * grava o arquivo e reenvia os atalhos ao processo main, para o atalho novo
 * (ou o texto novo de um atalho) valer na hora.
 */
export function useGameSearches() {
  const settings = computed(() => getAddonSettings(AppConfig()).gameSearch);

  function update(change: (current: GameSearchSettings) => GameSearchSettings) {
    const all = getAddonSettings(AppConfig());
    all.gameSearch = change(all.gameSearch);
    setAddonSettings(AppConfig(), all);
    saveConfig();
    pushHostConfig();
  }

  return { settings, update };
}
