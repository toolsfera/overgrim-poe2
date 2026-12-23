import { AppConfig, getSavedConfig, saveConfig } from "@/web/Config";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  GAME_FILES_ROUTE,
  type GameFilesResponse,
  type GameLanguage,
} from "@ipc/ext/game-language";
import { getAddonSettings } from "../ee2-config/addon-settings";

/** O que o app achou do jogo; `null` sem resposta. Nunca atrasa a abertura do app. */
export async function fetchGameFiles(): Promise<GameFilesResponse | null> {
  try {
    const response = await fetch(GAME_FILES_ROUTE, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    return (await response.json()) as GameFilesResponse;
  } catch {
    return null;
  }
}

export const fetchGameLanguage = async (): Promise<GameLanguage | null> =>
  (await fetchGameFiles())?.language ?? null;

/** Troca o idioma dos itens pelo do jogo, a não ser que a pessoa tenha escolhido outro. */
export async function followGameLanguage(): Promise<void> {
  if (!getAddonSettings(AppConfig()).autoGameLanguage) return;
  const language = await fetchGameLanguage();
  if (!language || language === AppConfig().language) return;
  AppConfig().language = language;
  if (language !== "cmn-Hant") AppConfig().realm = "pc-ggg";
  // Instalação nova: quem grava a primeira configuração são as boas-vindas.
  if (getSavedConfig()) saveConfig();
}
