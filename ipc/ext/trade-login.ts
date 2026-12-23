/** POST `?host=`: abre a página oficial de login; responde quando a janela fecha. */
export const TRADE_LOGIN_ROUTE = "/ext-api/trade-login";

/** Sites oficiais do trade, um por idioma (os de `poeWebApi` do EE2). */
export const TRADE_HOSTS = [
  "www.pathofexile.com",
  "br.pathofexile.com",
  "de.pathofexile.com",
  "es.pathofexile.com",
  "fr.pathofexile.com",
  "jp.pathofexile.com",
  "ru.pathofexile.com",
  "th.pathofexile.com",
  "pathofexile.tw",
  "poe.kakaogames.com",
] as const;
export type TradeHost = (typeof TRADE_HOSTS)[number];

export function isTradeHost(value: unknown): value is TradeHost {
  return TRADE_HOSTS.some((host) => host === value);
}
