import { PRICE_BACKEND_HOST } from "@ipc/ext/price-backend";
import { priceDataSources } from "../../core/pricing/price-sources";

type ProxyFetch = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Busca um arquivo de preços tentando as fontes em ordem. Passa para a próxima em
 * erro de rede ou resposta não-OK; cancelamento (AbortError) não tenta de novo.
 * Se todas falharem, devolve a última resposta ou relança o último erro, como o
 * `Host.proxy` original faria.
 */
export async function fetchPriceData(
  proxy: ProxyFetch,
  path: string,
  init?: RequestInit,
  backendHost: string | null = PRICE_BACKEND_HOST,
): Promise<Response> {
  const sources = priceDataSources(path, backendHost);
  let lastError: unknown;
  let lastResponse: Response | undefined;

  for (const source of sources) {
    try {
      const response = await proxy(source, init);

      if (response.ok) {
        return response;
      }

      lastResponse = response;
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        throw error;
      }

      lastError = error;
    }
  }

  if (lastResponse) {
    return lastResponse;
  }

  throw lastError;
}
