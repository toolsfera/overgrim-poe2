import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { TOOL_STORAGE_ROUTE, type ToolStorageKey } from "@ipc/ext/tool-storage";

const headers = { [EXT_CLIENT_HEADER]: "1" };

/** `null` quando ainda não há arquivo; erro quando há e não deu para ler. */
export async function readToolFile(
  key: ToolStorageKey,
): Promise<{ value: unknown } | null> {
  const response = await fetch(`${TOOL_STORAGE_ROUTE}${key}`, { headers });

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as { value: unknown };
}

/** Grava um de cada vez; do que chega enquanto isso, só o último. */
export function toolFileWriter(key: ToolStorageKey): (json: string) => void {
  let latest: string | undefined;
  let writing = false;

  async function flush() {
    if (writing) {
      return;
    }

    writing = true;

    try {
      while (latest !== undefined) {
        const body = latest;
        latest = undefined;
        const response = await fetch(`${TOOL_STORAGE_ROUTE}${key}`, {
          method: "PUT",
          headers: { ...headers, "content-type": "application/json" },
          body,
          keepalive: body.length <= 15_000,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
      }
    } catch (error) {
      console.warn("Tool state not saved to its file", key, error);
    } finally {
      writing = false;
    }
  }

  return (json) => {
    latest = json;
    flush();
  };
}
