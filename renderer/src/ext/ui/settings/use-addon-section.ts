import { computed, reactive, watch } from "vue";
import type { Config } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  readAddonSettings,
  type AddonSettings,
} from "../../core/settings/addon-settings";
import { originalOf } from "./unsaved/unsaved-store";

type Section = "ai" | "buildChecker" | "layout" | "priceCheck";

const beforeOf = (config: Config) => {
  const original = originalOf(config);
  return original ? getAddonSettings(original) : null;
};

/**
 * Um assunto das configurações do addon, na cópia que a janela edita. Grava só o que é dele, já
 * normalizado: duas seções na mesma página não desfazem uma à outra.
 */
export function useAddonSection<S extends Section>(config: Config, section: S) {
  const value = reactive(
    JSON.parse(JSON.stringify(getAddonSettings(config)[section])),
  ) as AddonSettings[S];
  watch(
    value,
    (next) =>
      setAddonSettings(
        config,
        readAddonSettings({
          ...getAddonSettings(config),
          [section]: JSON.parse(JSON.stringify(next)),
        }),
      ),
    { deep: true },
  );
  /** Pontinho de "alterado e não salvo". */
  const changed = (key: keyof AddonSettings[S]) => {
    const before = beforeOf(config);
    return (
      !!before &&
      JSON.stringify(value[key]) !== JSON.stringify(before[section][key])
    );
  };
  return { value, changed };
}

/** Um liga e desliga que mora na raiz das configurações do addon. */
export function useAddonFlag(
  config: Config,
  key: "startWithWindows" | "autoUpdate" | "autoGameData",
) {
  return {
    value: computed({
      get: () => getAddonSettings(config)[key],
      set: (enabled: boolean) =>
        setAddonSettings(config, {
          ...getAddonSettings(config),
          [key]: enabled,
        }),
    }),
    changed: computed(() => {
      const before = beforeOf(config);
      return !!before && before[key] !== getAddonSettings(config)[key];
    }),
  };
}
