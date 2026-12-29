import { savedAddonSettings, type LoadConfig } from "../http/saved-config";
import type { PobAppOptions } from "./pob-app";

/** Onde procurar o PoB: instalação padrão e, se configurada, a pasta de builds portátil. */
export async function pobSearchOptions(
  loadConfig: LoadConfig,
): Promise<PobAppOptions> {
  const { buildChecker } = await savedAddonSettings(loadConfig);
  return {
    appData: process.env.APPDATA,
    localAppData: process.env.LOCALAPPDATA,
    pobFolder: buildChecker.pobFolder || undefined,
  };
}
