import {
  EE2_PRICE_PROXY,
  PRICE_BACKEND_PATH_PREFIX,
} from "@ipc/ext/price-backend";

/**
 * Endereços (para o `/proxy/` do main) onde buscar um arquivo de preços, na ordem
 * de tentativa: o backend próprio, se configurado, e depois o proxy do EE2.
 */
export function priceDataSources(
  path: string,
  backendHost: string | null,
): string[] {
  const clean = path.replace(/^\/+/, "");
  const ee2 = `${EE2_PRICE_PROXY}/${clean}`;
  return backendHost
    ? [`${backendHost}/${PRICE_BACKEND_PATH_PREFIX}/${clean}`, ee2]
    : [ee2];
}
