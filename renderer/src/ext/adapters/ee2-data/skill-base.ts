import { siteName } from "./shown-names";
import { ITEM_BY_REF, type BaseType } from "@/assets/data";
import { AppConfig } from "@/web/Config";

/**
 * Bases que concedem uma habilidade (ex.: Rattling Sceptre dá o Guerreiro
 * Esquelético). Trocar de base perde a habilidade, então a busca de upgrade tem
 * de ficar nela.
 */
export interface SkillBase {
  /** Nome no idioma do jogo, para mostrar. */
  name: string;
  /** Nome que o trade espera (inglês no site www). */
  trade: string;
}

export function grantsSkill(info: Pick<BaseType, "tags"> | undefined): boolean {
  return Boolean(info?.tags?.some((tag) => tag.endsWith("_implicit_skill")));
}

function tradeName(info: BaseType): string {
  const useEn =
    (AppConfig().language === "cmn-Hant" && AppConfig().realm === "pc-ggg") ||
    AppConfig().preferredTradeSite === "www";
  return useEn ? info.refName : siteName(info);
}

/** Uma única pelo nome em inglês do guia: nome no idioma do jogo e o do trade. */
export function uniqueForTrade(ref: string): SkillBase {
  const info = ITEM_BY_REF("UNIQUE", ref)?.[0];
  return info
    ? { name: info.name, trade: tradeName(info) }
    : { name: ref, trade: ref };
}

/**
 * A base que a busca deve exigir: a do guia, se ela concede habilidade; sem base
 * no guia, a do item na mão, se ela concede habilidade.
 */
export function skillBaseFor(
  guideBase: string | undefined,
  current: BaseType | undefined,
): SkillBase | undefined {
  const fromGuide = guideBase ? ITEM_BY_REF("ITEM", guideBase)?.[0] : undefined;
  const info = guideBase ? fromGuide : current;

  if (!info || !grantsSkill(info)) {
    return undefined;
  }

  return { name: info.name, trade: tradeName(info) };
}

/** Qualquer item, gema ou base pelo nome em inglês: nome para mostrar e nome que o trade espera. */
export function itemForTrade(
  ref: string,
  namespace: BaseType["namespace"] = "ITEM",
): SkillBase & { icon?: string } {
  const info = ITEM_BY_REF(namespace, ref)?.[0];

  if (!info) {
    return { name: ref, trade: ref };
  }

  return {
    name: info.name,
    trade: tradeName(info),
    icon: info.icon?.startsWith("https://") ? info.icon : undefined,
  };
}
