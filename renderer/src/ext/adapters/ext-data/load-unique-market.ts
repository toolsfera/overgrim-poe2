import { err, ok, type Result } from "neverthrow";
import {
  parseMarketSnapshot,
  type MarketSnapshot,
} from "../../core/uniques/ranking";
import { describe } from "./load-waystone-data";

const URL = `${import.meta.env.BASE_URL}ext-data/uniques/market-snapshot.json`;

let cached: Promise<Result<MarketSnapshot, string>> | undefined;

/**
 * Carrega uma vez o retrato do mercado de únicos embutido no app
 * (gerado por src/ext/dev/market/fetch-unique-market.mjs).
 */
export function loadUniqueMarket(): Promise<Result<MarketSnapshot, string>> {
  cached ??= (async () => {
    try {
      const response = await fetch(URL);

      if (!response.ok) {
        return err(`market-snapshot.json: HTTP ${response.status}`);
      }

      const parsed = parseMarketSnapshot(await response.text());
      return parsed.isErr()
        ? err(describe("market-snapshot.json", parsed.error))
        : ok(parsed.value);
    } catch (error) {
      return err(`market-snapshot.json: ${(error as Error).message}`);
    }
  })();
  return cached;
}
