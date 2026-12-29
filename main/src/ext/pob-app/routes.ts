import {
  POB_APP_CLOSE_ROUTE,
  POB_APP_FORCE_PARAM,
  POB_APP_OPEN_ROUTE,
  POB_APP_ROUTE,
  type PobAppResponse,
} from "../../../../ipc/ext/pob-app";
import type { LocalFunction } from "../dev/local-function";
import type { Route } from "../http/router";
import type { LoadConfig } from "../http/saved-config";
import { closePobApp, openPobApp, pobAppStatus } from "./pob-app";
import { pobSearchOptions } from "./search-options";

export function pobAppRoutes(
  loadConfig: LoadConfig,
  localFunction?: LocalFunction,
): Route[] {
  return [
    {
      method: "GET",
      path: POB_APP_ROUTE,
      handle: async () =>
        await pobAppStatus(await pobSearchOptions(loadConfig)),
    },
    {
      method: "POST",
      path: POB_APP_OPEN_ROUTE,
      handle: async ({ url }) => {
        const options = await pobSearchOptions(loadConfig);
        const force = url.searchParams.get(POB_APP_FORCE_PARAM) === "1";
        const local = await localFunction?.<PobAppResponse>(
          "pob-open",
          { ...options, force },
          { timeoutMs: 60_000 },
        );
        return local ?? (await openPobApp(options));
      },
    },
    {
      method: "POST",
      path: POB_APP_CLOSE_ROUTE,
      handle: async () => await closePobApp(await pobSearchOptions(loadConfig)),
    },
  ];
}
