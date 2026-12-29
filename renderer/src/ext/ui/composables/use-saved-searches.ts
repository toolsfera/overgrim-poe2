import { offerUndo } from "../toast/toast-store";
import { computed } from "vue";
import { AppConfig, saveConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  addSavedSearch,
  removeSavedSearch,
} from "../../core/crafting/guide-search";

/**
 * Buscas salvas de um guia, guardadas na config do EE2 (chave `ext`). A lista é
 * reativa porque a config do EE2 é; cada mudança grava o arquivo na hora.
 */
export function useSavedSearches(guide: string) {
  const saved = computed(
    () => getAddonSettings(AppConfig()).guides.savedSearches[guide] ?? [],
  );

  function update(change: (list: string[]) => string[]) {
    const settings = getAddonSettings(AppConfig());
    const next = change(settings.guides.savedSearches[guide] ?? []);
    // Lista vazia some na próxima leitura (readAddonSettings descarta).
    settings.guides.savedSearches[guide] = next;
    setAddonSettings(AppConfig(), settings);
    saveConfig();
  }

  return {
    saved,
    save: (query: string) => update((list) => addSavedSearch(list, query)),
    remove: (query: string) => {
      const before = saved.value;
      update((list) => removeSavedSearch(list, query));
      offerUndo("search", () => update(() => [...before]));
    },
  };
}
