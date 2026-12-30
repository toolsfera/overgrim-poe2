import { err, ok, type Result } from "neverthrow";
import {
  parseFundamentalsRules,
  type FundamentalsRules,
} from "../../core/build-checker/rules";
import { describe } from "./load-waystone-data";

const URL = `${import.meta.env.BASE_URL}ext-data/build-checker/rules.json`;

let cached: Promise<Result<FundamentalsRules, string>> | undefined;

/** Carrega uma vez os limiares das regras de fundamentos empacotados no app. */
export function loadBuildCheckerRules(): Promise<
  Result<FundamentalsRules, string>
> {
  cached ??= (async () => {
    try {
      const response = await fetch(URL);

      if (!response.ok) {
        return err(`rules.json: HTTP ${response.status}`);
      }

      const parsed = parseFundamentalsRules(await response.text());
      return parsed.isErr()
        ? err(describe("rules.json", parsed.error))
        : ok(parsed.value);
    } catch (error) {
      return err(`rules.json: ${(error as Error).message}`);
    }
  })();
  return cached;
}
