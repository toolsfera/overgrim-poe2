import { err, ok, type Result } from "neverthrow";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  LOOT_FILTER_SOURCE_ROUTE,
  LOOT_FILTER_OPEN_FOLDER_ROUTE,
  LOOT_FILTER_WRITE_ROUTE,
  type LootFilterSourceResponse,
  type LootFilterStyle,
  type LootFilterWriteResponse,
} from "@ipc/ext/loot-filter";

const headers = { [EXT_CLIENT_HEADER]: "1" };

/** Erro do host: `code` vem do main (`blocked`, `invalid-name`…) ou é o texto da falha. */
export interface LootFilterHostError {
  code: string;
  /** Com `blocked`: o executável a liberar no "Acesso controlado a pastas". */
  appPath?: string;
  /** Com `blocked`: a pasta onde criar o arquivo à mão. */
  folder?: string;
}

async function readJson<T>(
  response: Response,
): Promise<Result<T, LootFilterHostError>> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
      appPath?: string;
      folder?: string;
    };
    return err({
      code: body.error ?? `HTTP ${response.status}`,
      appPath: body.appPath,
      folder: body.folder,
    });
  }

  return ok((await response.json()) as T);
}

/** Filtro SOFT do estilo (GitHub, cache ou cópia embutida, nessa ordem). */
export async function fetchFilterSource(
  style: LootFilterStyle,
): Promise<Result<LootFilterSourceResponse, LootFilterHostError>> {
  try {
    const response = await fetch(
      `${LOOT_FILTER_SOURCE_ROUTE}?style=${encodeURIComponent(style)}`,
      { headers },
    );
    return await readJson<LootFilterSourceResponse>(response);
  } catch (error) {
    return err({ code: String(error) });
  }
}

/** Grava `<name>.filter` em `Documentos/My Games/Path of Exile 2`. */
export async function writeFilter(
  name: string,
  content: string,
): Promise<Result<LootFilterWriteResponse, LootFilterHostError>> {
  try {
    const response = await fetch(LOOT_FILTER_WRITE_ROUTE, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ name, content }),
    });
    return await readJson<LootFilterWriteResponse>(response);
  } catch (error) {
    return err({ code: String(error) });
  }
}

/** Abre `Documentos/My Games/Path of Exile 2` no Explorer. */
export async function openFilterFolder(): Promise<
  Result<{ folder: string }, LootFilterHostError>
> {
  try {
    const response = await fetch(LOOT_FILTER_OPEN_FOLDER_ROUTE, {
      method: "POST",
      headers,
    });
    return await readJson<{ folder: string }>(response);
  } catch (error) {
    return err({ code: String(error) });
  }
}
