import {
  POB_ENGINE_MAX_BYTES,
  POB_ENGINE_ROUTE,
  readEngineBuild,
  readEngineQuery,
  type PobEngineResponse,
} from "../../../../ipc/ext/pob-engine";
import { HttpError, parseJson, type Route } from "../http/router";
import type { LoadConfig } from "../http/saved-config";
import { pobSearchOptions } from "../pob-app/search-options";
import { findPobEngine, type PobEngine } from "./engine";

export function pobEngineRoutes(
  engine: Pick<PobEngine, "ask">,
  loadConfig: LoadConfig,
): Route[] {
  return [
    {
      method: "POST",
      path: POB_ENGINE_ROUTE,
      handle: async ({ readText }): Promise<PobEngineResponse> => {
        const request = parseJson(await readText(POB_ENGINE_MAX_BYTES)) as
          { query?: unknown } | null | undefined;
        const query = readEngineQuery(request?.query);
        const build = readEngineBuild(request);

        if (!query || !build) {
          throw new HttpError(400, "invalid-query");
        }

        if (process.platform !== "win32") {
          return { ok: false, error: "unsupported" };
        }

        const pobDir = await findPobEngine(await pobSearchOptions(loadConfig));

        if (!pobDir) {
          return { ok: false, error: "not-found" };
        }

        return await engine.ask(pobDir, build, query);
      },
    },
  ];
}
