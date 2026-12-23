import { ITEM_BY_REF } from "@/assets/data";

/** Nomes do jogo que faltam ou estão diferentes nos dados do EE2 (inglês -> idioma). */
let fromGame: Readonly<Record<string, string>> = {};
export function setLocalGemNames(names: Readonly<Record<string, string>>) {
  fromGame = names;
}

/** Descrições no idioma da tela; sem elas, vale a em inglês dos dados. */
let descriptions: Readonly<Record<string, string>> = {};
export function setGemDescriptions(texts: Readonly<Record<string, string>>) {
  descriptions = texts;
}
export function localGemDescription(name: string): string | undefined {
  return Object.hasOwn(descriptions, name) ? descriptions[name] : undefined;
}

/**
 * Gemas que o jogo nomeia com o monstro ("Spectre: Vaal Guard"); o EE2 não as traz. O guia só
 * diz a gema, sem o monstro.
 */
const MOULDS = new Set(["Spectre", "Companion"]);

/** Nome da gema como o jogo escreve no idioma dos dados; sem tradução, o inglês. */
export function localGemName(name: string): string {
  if (Object.hasOwn(fromGame, name)) return fromGame[name];
  const local = ITEM_BY_REF("GEM", name)?.[0]?.name;
  if (local) return local;
  const [mould, monster] = name.split(": ", 2);
  return monster && MOULDS.has(mould)
    ? `${localGemName(mould)}: ${monster}`
    : name;
}

/** O nome em inglês, para achar a gema num guia, quando a tela mostra outro. */
export function englishGemName(name: string): string | undefined {
  return localGemName(name) === name ? undefined : name;
}

/** Ícone da gema no CDN do jogo, como o EE2 já usa; só endereços https. */
export function gemIcon(name: string): string | undefined {
  const icon = ITEM_BY_REF("GEM", name)?.[0]?.icon;
  return icon?.startsWith("https://") ? icon : undefined;
}

/**
 * Ícone genérico para as gemas que vêm sem ícone nos dados do EE2 (`%NOT_FOUND%`, cerca
 * de 1 em 5): a gema bruta oficial do mesmo tipo, para a lista não ficar com buracos.
 */
export function genericGemIcon(support: boolean): string | undefined {
  const ref = support ? "Uncut Support Gem" : "Uncut Skill Gem";
  const icon = ITEM_BY_REF("ITEM", ref)?.[0]?.icon;
  return icon?.startsWith("https://") ? icon : undefined;
}

/**
 * O EE2 conhece a gema? Fora dele ficam habilidades que só vêm de ascendência
 * ou de único, que o Path of Building lista junto com as gemas.
 */
export function isKnownGem(name: string): boolean {
  return MOULDS.has(name) || (ITEM_BY_REF("GEM", name)?.length ?? 0) > 0;
}
