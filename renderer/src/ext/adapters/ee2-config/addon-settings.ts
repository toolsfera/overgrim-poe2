import { AppConfig, type Config } from "@/web/Config";
import {
  readAddonSettings,
  type AddonSettings,
} from "../../core/settings/addon-settings";

/**
 * As configurações gerais do addon ficam na raiz da config do EE2, na chave `ext`.
 * O EE2 salva a config inteira como JSON e o `upgradeConfig` dele preserva chaves
 * desconhecidas, então nada no schema do upstream muda.
 */
const KEY = "ext";

type WithExt = Config & { [KEY]?: unknown };

export function getAddonSettings(config: Config | null): AddonSettings {
  return readAddonSettings((config as WithExt | null)?.[KEY]);
}

export function setAddonSettings(
  config: Config,
  settings: AddonSettings,
): void {
  (config as WithExt)[KEY] = settings;
}

/** Respiro entre as janelas do overlay e a borda do monitor, em px. */
export const edgePadding = () =>
  getAddonSettings(AppConfig()).appearance.edgePadding;
