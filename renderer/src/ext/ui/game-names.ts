import { AppConfig } from "../adapters/ee2/config";
import type { LocalizedText } from "../core/waystone/types";
import { localize } from "./i18n";

/**
 * O idioma dos nomes que o jogo escreve (item, gema, área, chefe): o do cliente da pessoa, que pode não
 * ser o do addon. Os dados do addon têm português e inglês; nos outros vale o inglês.
 */
export const gameLocale = () => (AppConfig()?.language === "pt" ? "pt" : "en");

/** Um nome como a pessoa o vê no jogo. Para explicação, `localize` com o `locale`. */
export const gameName = (text: LocalizedText): string =>
  localize(text, gameLocale());
