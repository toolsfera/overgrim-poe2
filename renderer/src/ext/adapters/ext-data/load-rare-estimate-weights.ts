import { err, ok, type Result } from "neverthrow";
import {
  parseRareEstimateWeights,
  type RareEstimateWeights,
} from "../../core/pricing/rare-estimate";
import { describe } from "./load-waystone-data";

const URL = `${import.meta.env.BASE_URL}ext-data/pricing/rare-estimate.json`;

let cached: Promise<Result<RareEstimateWeights, string>> | undefined;

/** Carrega uma vez os pesos da estimativa de raros empacotados no app. */
export function loadRareEstimateWeights(): Promise<
  Result<RareEstimateWeights, string>
> {
  cached ??= (async () => {
    try {
      const response = await fetch(URL);

      if (!response.ok) {
        return err(`rare-estimate.json: HTTP ${response.status}`);
      }

      const parsed = parseRareEstimateWeights(await response.text());
      return parsed.isErr()
        ? err(describe("rare-estimate.json", parsed.error))
        : ok(parsed.value);
    } catch (error) {
      return err(`rare-estimate.json: ${(error as Error).message}`);
    }
  })();
  return cached;
}
