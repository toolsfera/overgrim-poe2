import { AppConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";

/** Largura das janelas do item no modo compacto, em rem. */
export const COMPACT_REM = 30;

/** Só a decisão, os mods que importam e o preço, no Ctrl+D e no Alt+D. */
export const isCompact = () => getAddonSettings(AppConfig()).priceCheck.compact;

/**
 * Só troca na memória: o overlay salva quando a janela do item fecha. Salvar aqui traz de volta a
 * config com ela fechada, e no lugar aparece o overlay inteiro.
 */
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
}
