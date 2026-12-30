import { AppConfig, getSavedConfig, saveConfig } from "@/web/Config";
import { Host } from "@/web/background/IPC";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  GAME_FILES_ROUTE,
  type GameFilesResponse,
  type GameLanguage,
} from "@ipc/ext/game-language";
import {
  getAddonSettings,
  setAddonSettings,
} from "../ee2-config/addon-settings";

/** O que o app achou do jogo; `null` sem resposta. Nunca atrasa a abertura do app. */
export async function fetchGameFiles(): Promise<GameFilesResponse | null> {
  try {
    const response = await fetch(GAME_FILES_ROUTE, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
      signal: AbortSignal.timeout(1500),
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as GameFilesResponse;
  } catch {
    return null;
  }
}

export const fetchGameLanguage = async (): Promise<GameLanguage | null> =>
  (await fetchGameFiles())?.language ?? null;

/**
 * Troca o idioma dos itens pelo do jogo, com as opções de nomes em inglês dele, a não ser que a
 * pessoa tenha escolhido outro.
 */
export async function followGameLanguage(): Promise<void> {
  const settings = getAddonSettings(AppConfig());

  if (!settings.autoGameLanguage) {
    return;
  }

  const files = await fetchGameFiles();

  if (!files?.language) {
    return;
  }

  const { language, englishNames = settings.englishNames } = files;
  const sameNames =
    englishNames.items === settings.englishNames.items &&
    englishNames.skills === settings.englishNames.skills;

  if (language === AppConfig().language && sameNames) {
    return;
  }

  AppConfig().language = language;

  if (language !== "cmn-Hant") {
    AppConfig().realm = "pc-ggg";
  }

  if (!sameNames) {
    setAddonSettings(AppConfig(), {
      ...getAddonSettings(AppConfig()),
      englishNames,
    });
  }

  // Instalação nova: quem grava a primeira configuração são as boas-vindas.
  if (getSavedConfig()) {
    saveConfig();
  }
}

/** Entre uma conferida e outra, com o app aberto. */
const FOLLOW_EVERY_MS = 30_000;

/** Quem muda a opção no jogo vê o app mudar na próxima vez que abre o overlay. */
export function keepFollowingGame(): void {
  let last = Date.now();
  Host.onEvent("MAIN->OVERLAY::focus-change", ({ overlay }) => {
    if (!overlay || Date.now() - last < FOLLOW_EVERY_MS) {
      return;
    }

    last = Date.now();
    followGameLanguage().catch(() => undefined);
  });
}
