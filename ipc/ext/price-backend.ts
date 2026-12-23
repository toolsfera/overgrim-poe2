/**
 * Fonte dos dados de preço (poe.ninja agregado). Decisão do usuário: usar o proxy do
 * EE2 por enquanto e migrar depois para um backend leve próprio (APIs com cache),
 * mantendo o proxy do EE2 como fallback.
 *
 * Para migrar: pôr o host do backend aqui. O renderer passa a tentá-lo primeiro e o
 * main o inclui na lista de hosts do proxy. O backend precisa servir os mesmos caminhos
 * do proxy do EE2 (`data/item-drop.json`, `data/namespaceMap.json`,
 * `<liga>/overviewData.json`) sob `PRICE_BACKEND_PATH_PREFIX`.
 */
export const PRICE_BACKEND_HOST: string | null = null;
export const PRICE_BACKEND_PATH_PREFIX = "prices";

/** Proxy do mantenedor do EE2: fonte atual e fallback depois da migração. */
export const EE2_PRICE_PROXY = "api.exiledexchange2.dev/proxy";
