/** O que o app acha sozinho do jogo instalado: o idioma do cliente e o log. */
export const GAME_FILES_ROUTE = "/ext-api/game-files";

/** Como o app chama cada idioma do jogo; os itens dele estão em `public/data/<código>`. */
export const GAME_LANGUAGES = {
  pt: "Português (Brasil)",
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  ru: "Русский",
  ja: "日本語",
  ko: "한국어",
  "cmn-Hant": "正體中文",
  th: "ภาษาไทย",
} as const;
export type GameLanguage = keyof typeof GAME_LANGUAGES;

export const isGameLanguage = (value: unknown): value is GameLanguage =>
  typeof value === "string" && Object.keys(GAME_LANGUAGES).includes(value);

/** O jogo escreve `pt-BR`, `en`, `zh-tw`...: vale a parte antes do hífen. */
export function gameLanguageFromConfig(ini: string): GameLanguage | null {
  const section = /^\[LANGUAGE\]\s*$([^]*?)(?=^\[|$(?![^]))/im.exec(ini)?.[1];
  const code = section && /^language\s*=\s*([a-z]+)/im.exec(section)?.[1];

  if (!code) {
    return null;
  }

  const short = code.toLowerCase();

  if (short === "zh") {
    return "cmn-Hant";
  }

  return isGameLanguage(short) ? short : null;
}

/** As opções "Mostrar nomes dos itens / das habilidades em inglês" do jogo. */
export interface EnglishNames {
  items: boolean;
  skills: boolean;
}

export function englishNamesFromConfig(ini: string): EnglishNames {
  const isOn = (key: string) =>
    new RegExp(`^${key}\\s*=\\s*true\\s*$`, "im").test(ini);
  return {
    items: isOn("show_english_item_names"),
    skills: isOn("show_english_skill_names"),
  };
}

/** `language` é `null` quando o arquivo do jogo não foi achado. */
export interface GameFilesResponse {
  language: GameLanguage | null;
  englishNames: EnglishNames;
  logFound: boolean;
}
