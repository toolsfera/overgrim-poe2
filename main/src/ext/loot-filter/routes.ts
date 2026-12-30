import { mkdir } from "node:fs/promises";
import {
  isLootFilterStyle,
  LOOT_FILTER_MAX_BYTES,
  LOOT_FILTER_OPEN_FOLDER_ROUTE,
  LOOT_FILTER_SOURCE_ROUTE,
  LOOT_FILTER_WRITE_ROUTE,
  type LootFilterBlockedResponse,
  type LootFilterWriteResponse,
} from "../../../../ipc/ext/loot-filter";
import { HttpError, parseJson, type Route } from "../http/router";
import { getLootFilterSource, type LootFilterSourceDeps } from "./source";
import {
  lootFilterFolder,
  LootFilterWriteError,
  syncLootFilterSounds,
  usesCustomSounds,
  writeLootFilter,
} from "./write";

/** Cache em disco e cópia embutida do filtro base. */
export type LootFilterFiles = Pick<
  LootFilterSourceDeps,
  "cacheDir" | "bundledPath"
> &
  Partial<Pick<LootFilterSourceDeps, "fetch" | "now">> & {
    /** Pastas candidatas com os sons próprios (empacotado e dev); vale a primeira que existe. */
    soundDirs?: string[];
    /** Nos perfis dev, filtros e sons ficam em Documentos do próprio perfil. */
    documentsDir?: string;
  };

export interface LootFilterRoutesDeps {
  documentsDir: () => string;
  lootFilter?: LootFilterFiles;
  /** Abre uma pasta no Explorer (no app, `shell.openPath`). */
  openFolder?: (folder: string) => Promise<void>;
}

export function lootFilterRoutes({
  documentsDir,
  lootFilter,
  openFolder,
}: LootFilterRoutesDeps): Route[] {
  const gameDocuments = () => lootFilter?.documentsDir ?? documentsDir();
  const routes: Route[] = [
    {
      method: "POST",
      path: LOOT_FILTER_WRITE_ROUTE,
      handle: async ({ readText }) => {
        // O corpo pode chegar a 2 MiB de filtro; o resto é margem do JSON.
        const parsed = parseJson(
          await readText(LOOT_FILTER_MAX_BYTES * 2 + 1024),
        ) as { name?: unknown; content?: unknown } | undefined;

        if (parsed === undefined) {
          throw new HttpError(400, "invalid-json");
        }

        return await saveFilter(
          gameDocuments(),
          parsed,
          lootFilter?.soundDirs ?? [],
        );
      },
    },
  ];

  if (lootFilter) {
    routes.push({
      method: "GET",
      path: LOOT_FILTER_SOURCE_ROUTE,
      handle: async ({ url }) => {
        const style = url.searchParams.get("style") ?? "default";

        if (!isLootFilterStyle(style)) {
          throw new HttpError(400, "invalid-style");
        }

        return await getLootFilterSource(
          {
            fetch: globalThis.fetch,
            now: () => Date.now(),
            ...lootFilter,
          },
          style,
        );
      },
    });
  }

  if (openFolder) {
    routes.push({
      method: "POST",
      path: LOOT_FILTER_OPEN_FOLDER_ROUTE,
      handle: async () => {
        const folder = lootFilterFolder(gameDocuments());
        await mkdir(folder, { recursive: true });
        await openFolder(folder);
        return { folder };
      },
    });
  }

  return routes;
}

async function saveFilter(
  documentsDir: string,
  { name, content }: { name?: unknown; content?: unknown },
  soundDirs: string[],
): Promise<LootFilterWriteResponse> {
  let path: string;

  try {
    path = await writeLootFilter(documentsDir, name, content);
  } catch (error) {
    if (!(error instanceof LootFilterWriteError)) {
      throw error;
    }

    if (error.message !== "blocked") {
      throw new HttpError(400, error.message);
    }

    // `appPath`: o executável que o usuário precisa liberar no Windows.
    throw new HttpError(403, "blocked", {
      folder: lootFilterFolder(documentsDir),
      appPath: process.execPath,
    } satisfies Omit<LootFilterBlockedResponse, "error">);
  }

  if (!soundDirs.length || !usesCustomSounds(String(content))) {
    return { path };
  }

  try {
    return {
      path,
      soundsCopied: await syncLootFilterSounds(documentsDir, soundDirs),
    };
  } catch {
    return { path, soundsFailed: true };
  }
}
