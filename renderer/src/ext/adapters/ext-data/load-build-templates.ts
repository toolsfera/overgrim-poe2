import { err, ok, type Result } from "neverthrow";
import {
  parseBuildTemplates,
  type BuildTemplate,
} from "../../core/build-plan/build-templates";
import { describe } from "./load-waystone-data";

const URL = `${import.meta.env.BASE_URL}ext-data/build-checker/templates.json`;

let cached: Promise<Result<BuildTemplate[], string>> | undefined;

/** Carrega uma vez os modelos de build que vêm com os dados do jogo. */
export function loadBuildTemplates(): Promise<Result<BuildTemplate[], string>> {
  cached ??= (async () => {
    try {
      const response = await fetch(URL);

      if (!response.ok) {
        return err(`templates.json: HTTP ${response.status}`);
      }

      const parsed = parseBuildTemplates(await response.text());
      return parsed.isErr()
        ? err(describe("templates.json", parsed.error))
        : ok(parsed.value);
    } catch (error) {
      return err(`templates.json: ${(error as Error).message}`);
    }
  })();
  return cached;
}
