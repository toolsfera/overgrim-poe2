import type { Config } from "../../adapters/ee2/config";
import type { AddonSettings } from "../../core/settings/addon-settings";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { originalOf } from "./unsaved/unsaved-store";

type HotkeyOwner = { hotkey: string | null };

/**
 * Um atalho do addon como campo da página "Teclas de atalho" do EE2. Lê e grava na cópia
 * que a janela edita; `extSource` diz o valor de quando ela abriu (pontinho de não salvo).
 */
function hotkeyModel(
  config: Config,
  pick: (settings: AddonSettings) => HotkeyOwner | undefined,
) {
  return {
    get value(): string | null {
      return pick(getAddonSettings(config))?.hotkey ?? null;
    },
    set value(hotkey: string | null) {
      const settings = getAddonSettings(config);
      const owner = pick(settings);

      if (!owner) {
        return;
      }

      owner.hotkey = hotkey;
      setAddonSettings(config, settings);
    },
    get extSource() {
      const original = originalOf(config);
      return {
        obj: pick(getAddonSettings(config)) ?? {},
        key: "hotkey",
        base: (original && pick(getAddonSettings(original))) ?? null,
      };
    },
  };
}

export function addonHotkeys(config: Config) {
  return [
    {
      translationKey: "ext.hotkeys.hide_widgets",
      hint: "ext.hotkeys.hide_widgets_hint",
      config: hotkeyModel(config, (settings) => settings.hideWidgets),
    },
    {
      translationKey: "ext.hotkeys.xp_edit",
      hint: "ext.hotkeys.xp_edit_hint",
      config: hotkeyModel(config, (settings) => settings.xpEdit),
    },
    {
      translationKey: "ext.lookup.name",
      config: hotkeyModel(config, (settings) => settings.lookup),
    },
    {
      translationKey: "ext.build_checker.worn.name",
      hint: "ext.build_checker.worn.hint",
      config: hotkeyModel(config, (settings) => settings.wornItem),
    },
    {
      translationKey: "ext.build_search.name",
      hint: "ext.build_search.hint",
      config: hotkeyModel(config, (settings) => settings.buildSearch),
    },
  ];
}

/** As janelas do item que se abrem sozinhas; a tecla de abrir tudo é a do EE2. */
export function itemWindowHotkeys(config: Config) {
  return {
    price: {
      translationKey: "ext.hotkeys.price_only",
      config: hotkeyModel(config, (settings) => settings.priceOnly),
    },
    craft: {
      translationKey: "ext.hotkeys.craft_only",
      config: hotkeyModel(config, (settings) => settings.craftLog),
    },
  };
}

/** As buscas do jogo salvas, cada uma com a sua tecla. O nome foi escrito pelo jogador. */
export function savedSearchHotkeys(config: Config) {
  return getAddonSettings(config).gameSearch.saved.map(({ name }) => ({
    translationKey: "",
    label: name,
    config: hotkeyModel(config, (settings) =>
      settings.gameSearch.saved.find((saved) => saved.name === name),
    ),
  }));
}
