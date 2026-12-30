import { useI18n, type Composer } from "vue-i18n";
import { en } from "./i18n/en";
import { pt } from "./i18n/pt";
import { currencyNamesPt, ee2Pt } from "./i18n/ee2-pt";
import { Settings as LuxonSettings } from "luxon";
import type { LocalizedText } from "../core/waystone/types";

/**
 * Textos do addon. São mesclados no vue-i18n do EE2 sob a chave `ext`,
 * sem editar os arquivos app_i18n.json do upstream.
 */
const messages: Record<string, typeof en> = { en, pt };

/** Correções nossas da tradução do EE2, por idioma (mescladas na raiz, não em `ext`). */
const ee2Fixes: Record<string, object> = { pt: ee2Pt };

/**
 * Mescla os textos do addon no idioma carregado. Chamado pelo `loadLang` do EE2
 * (ponto de integração em web/i18n.ts), então os textos existem antes de qualquer
 * componente montar, inclusive os nomes no menu da janela de configurações.
 */
export function installExtMessages(
  composer: Pick<Composer, "mergeLocaleMessage">,
  lang: string,
): void {
  // O fallback do EE2 é "en"; ele sempre precisa ter os textos.
  composer.mergeLocaleMessage("en", { ext: en });

  if (lang !== "en") {
    composer.mergeLocaleMessage(lang, { ext: messages[lang] ?? en });
  }

  const fixes = ee2Fixes[lang];

  if (fixes) {
    composer.mergeLocaleMessage(lang, fixes);
  }

  // Datas relativas dos anúncios ("há 2 h") no idioma da interface, não em inglês.
  LuxonSettings.defaultLocale = intlLocale(lang);
}

/** Código de idioma do EE2 para o padrão do Intl ("pt" é português do Brasil). */
export function intlLocale(lang: string): string {
  return lang === "pt" ? "pt-BR" : lang;
}

/** Nome da moeda de um anúncio no idioma da interface; sem tradução, fica o código. */
export function currencyName(id: string, lang: string): string {
  return (lang === "pt" ? currencyNamesPt[id] : undefined) ?? id;
}

/** Chave global para quem só tem o `t` do EE2 (ex.: o `name` de uma página de configurações). */
export function extKey(key: string): string {
  return `ext.${key}`;
}

/** `t` com o prefixo `ext.`. */
export function useExtI18n() {
  const i18n = useI18n({ useScope: "global" });
  return {
    t: (key: string, ...args: unknown[]) =>
      (i18n.t as (...list: unknown[]) => string)(extKey(key), ...args),
    locale: i18n.locale,
  };
}

/** Texto de dado do addon (presets etc.) no idioma da interface, com inglês de reserva. */
export function localize(text: LocalizedText, locale: string): string {
  return (locale === "pt" ? text.pt : undefined) ?? text.en;
}

/** Número com o separador decimal do idioma da interface ("148,1" em português). */
export function formatNumber(value: number, locale: string): string {
  const tag = intlLocale(locale);

  try {
    return new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(
      value,
    );
  } catch {
    return String(value);
  }
}
