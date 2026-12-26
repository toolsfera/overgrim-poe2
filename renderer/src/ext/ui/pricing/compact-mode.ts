import { AppConfig, saveConfig } from "@/web/Config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";

/** Largura das janelas do item no modo compacto, em rem. */
export const COMPACT_REM = 30;

/** Só a decisão, os mods que importam e o preço, no Ctrl+D e no Alt+D. */
export const isCompact = () => getAddonSettings(AppConfig()).priceCheck.compact;

export function toggleCompact(): void {
  const config = AppConfig();
  const settings = getAddonSettings(config);
  setAddonSettings(config, {
    ...settings,
    priceCheck: {
      ...settings.priceCheck,
      compact: !settings.priceCheck.compact,
    },
  });
  // Com a janela aberta, o salvamento comum espera ela fechar.
  saveConfig({ fromSettings: true });
}
