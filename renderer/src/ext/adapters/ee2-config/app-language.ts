import type { Config } from "@/web/Config";
import type { AppLanguage } from "../../core/settings/addon-settings";
import { getAddonSettings } from "./addon-settings";

/** Idioma dos textos do addon. Sem escolha, o do Windows; quem já usava em português continua. */
export function appLanguage(config: Config): AppLanguage {
  return (
    getAddonSettings(config).appLanguage ??
    (config.language === "pt" || /^pt\b/i.test(navigator.language)
      ? "pt"
      : "en")
  );
}
