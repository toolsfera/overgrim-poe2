import { err, ok, type Result } from "neverthrow";
import {
  parseBuildPaths,
  type BuildPath,
} from "../../core/build-plan/build-paths";
import { describe } from "./load-waystone-data";

const URL = `${import.meta.env.BASE_URL}ext-data/build-checker/paths.json`;

let cached: Promise<Result<Record<string, BuildPath>, string>> | undefined;

/** Carrega uma vez o caminho por nível de cada modelo de build. */
export function loadBuildPaths(): Promise<
  Result<Record<string, BuildPath>, string>
> {
  cached ??= (async () => {
    try {
      const response = await fetch(URL);

      if (!response.ok) {
        return err(`paths.json: HTTP ${response.status}`);
      }

      const parsed = parseBuildPaths(await response.text());
      return parsed.isErr()
        ? err(describe("paths.json", parsed.error))
        : ok(parsed.value);
    } catch (error) {
      return err(`paths.json: ${(error as Error).message}`);
    }
  })();
  return cached;
}
