import {
  isToolStorageKey,
  TOOL_STORAGE_MAX_BYTES,
  TOOL_STORAGE_ROUTE,
  type ToolStorageKey,
} from "../../../../ipc/ext/tool-storage";
import { HttpError, parseJson, type Route } from "./router";
import type { ToolStorage } from "./tool-storage";

function keyOf(rest: string): ToolStorageKey {
  if (!isToolStorageKey(rest)) {
    throw new HttpError(404, "not-found");
  }

  return rest;
}

export function toolStorageRoutes(storage: ToolStorage): Route[] {
  return [
    {
      method: "GET",
      path: TOOL_STORAGE_ROUTE,
      prefix: true,
      // Nada salvo ainda é o normal, e vira 204: um 404 encheria o console de erro falso.
      handle: async ({ rest }) =>
        (await storage.read(keyOf(rest))) ?? undefined,
    },
    {
      method: "PUT",
      path: TOOL_STORAGE_ROUTE,
      prefix: true,
      handle: async ({ rest, readText }) => {
        const key = keyOf(rest);
        const body = await readText(TOOL_STORAGE_MAX_BYTES);

        if (parseJson(body) === undefined) {
          throw new HttpError(400, "invalid-json");
        }

        await storage.write(key, body);
      },
    },
  ];
}
