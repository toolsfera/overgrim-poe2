import {
  BUILD_FILE_READ_ROUTE,
  BUILD_FILE_TRASH_ROUTE,
  BUILD_FILES_ROUTE,
  type BuildFileEntry,
  type BuildFileKind,
  type BuildFileReadResponse,
  type BuildFileTrashResponse,
  type BuildFilesListResponse,
} from "../../../../ipc/ext/build-files";
import { CAMPAIGN_LOG_ROUTE } from "../../../../ipc/ext/campaign-log";
import { CURRENT_CHARACTER_ROUTE } from "../../../../ipc/ext/current-character";
import type { Route } from "../http/router";
import {
  savedAddonSettings,
  savedLogConfig,
  type LoadConfig,
} from "../http/saved-config";
import { pobSearchOptions } from "../pob-app/search-options";
import type {
  CharacterImports,
  PobImport,
} from "../pob-engine/character-import";
import { findPobEngine, type PobEngine } from "../pob-engine/engine";
import {
  listBuildFiles,
  readBuildFile,
  resolveBuildFolder,
  trashBuildFile,
} from "./build-files";
import { readCampaignLog } from "./campaign-log";
import { readCurrentCharacter } from "./current-character";
import { detectPobBuildsFolder } from "./detect-pob";

export interface BuildFilesRoutesDeps {
  loadConfig: LoadConfig;
  documentsDir: () => string;
  /** Manda um arquivo para a lixeira (no app, `shell.trashItem`). */
  trashItem?: (fullPath: string) => Promise<void>;
  pobEngine?: Pick<PobEngine, "importCharacter">;
  /** O personagem que o PoB baixou e a pessoa ainda não salvou. */
  characterImports?: Pick<CharacterImports, "latest" | "target">;
}

interface BuildFolder {
  kind: BuildFileKind;
  folder: string;
}

export function buildFilesRoutes(deps: BuildFilesRoutesDeps): Route[] {
  const { loadConfig } = deps;
  return [
    {
      method: "GET",
      path: BUILD_FILES_ROUTE,
      handle: async ({ url }) => await listFiles(deps, url),
    },
    {
      method: "GET",
      path: BUILD_FILE_READ_ROUTE,
      handle: async ({ url }) => await readFile(deps, url),
    },
    {
      method: "POST",
      path: BUILD_FILE_TRASH_ROUTE,
      handle: async ({ url }) => await trashFile(deps, url),
    },
    {
      method: "GET",
      path: CURRENT_CHARACTER_ROUTE,
      handle: async () =>
        await readCurrentCharacter(await savedLogConfig(loadConfig)),
    },
    {
      method: "GET",
      path: CAMPAIGN_LOG_ROUTE,
      handle: async () =>
        await readCampaignLog(await savedLogConfig(loadConfig)),
    },
  ];
}

async function buildFolder(
  { loadConfig, documentsDir }: BuildFilesRoutesDeps,
  url: URL,
): Promise<BuildFolder | null> {
  const kind = url.searchParams.get("kind");

  if (kind !== "pob" && kind !== "plan") {
    return null;
  }

  const { buildChecker } = await savedAddonSettings(loadConfig);

  // Sem pasta configurada, o PoB pode estar em Documentos ou numa instalação portátil.
  if (kind === "pob" && !buildChecker.pobFolder) {
    return { kind, folder: await detectPobBuildsFolder(documentsDir()) };
  }

  return {
    kind,
    folder: resolveBuildFolder(kind, buildChecker, documentsDir()),
  };
}

async function listFiles(
  deps: BuildFilesRoutesDeps,
  url: URL,
): Promise<BuildFilesListResponse> {
  const target = await buildFolder(deps, url);

  if (!target) {
    return { ok: false, error: { kind: "invalid-file" } };
  }

  const listed = await listBuildFiles(target.folder, target.kind);

  if (!listed.ok) {
    return listed;
  }

  const fresh = await freshImport(deps, target, listed.value);
  return {
    ok: true,
    folder: target.folder,
    // A importação ainda não salva conta como mudança do arquivo.
    files: listed.value.map((entry) =>
      entry.file === fresh?.file
        ? { ...entry, modifiedMs: fresh.found.modifiedMs }
        : entry,
    ),
  };
}

/** O personagem que o PoB baixou depois de salvar, e a build que ele atualiza. */
async function freshImport(
  { loadConfig, pobEngine, characterImports }: BuildFilesRoutesDeps,
  { folder, kind }: BuildFolder,
  files: readonly BuildFileEntry[],
): Promise<{ file: string; pobDir: string; found: PobImport } | null> {
  if (kind !== "pob" || !characterImports || !pobEngine) {
    return null;
  }

  if (process.platform !== "win32") {
    return null;
  }

  const pobDir = await findPobEngine(await pobSearchOptions(loadConfig));
  const found = pobDir && (await characterImports.latest(pobDir));

  if (!found) {
    return null;
  }

  const entry = await characterImports.target(files, found, async (file) => {
    const read = await readBuildFile(folder, kind, file);
    return read.ok ? read.value : null;
  });
  return entry && { file: entry.file, pobDir, found };
}

async function readFile(
  deps: BuildFilesRoutesDeps,
  url: URL,
): Promise<BuildFileReadResponse> {
  const target = await buildFolder(deps, url);
  const file = url.searchParams.get("file");

  if (!target || !file) {
    return { ok: false, error: { kind: "invalid-file" } };
  }

  const read = await readBuildFile(target.folder, target.kind, file);

  if (!read.ok) {
    return read;
  }

  const listed = await listBuildFiles(target.folder, target.kind);
  const fresh = listed.ok && (await freshImport(deps, target, listed.value));
  const updated =
    fresh && fresh.file === file
      ? await deps.pobEngine?.importCharacter(
          fresh.pobDir,
          read.value,
          fresh.found.character,
        )
      : null;
  return { ok: true, contents: updated ?? read.value };
}

/** Só arquivos do PoB: a pasta de planos é do próprio jogo. */
async function trashFile(
  deps: BuildFilesRoutesDeps,
  url: URL,
): Promise<BuildFileTrashResponse> {
  const target = await buildFolder(deps, url);
  const file = url.searchParams.get("file");

  if (!target || target.kind !== "pob" || !file || !deps.trashItem) {
    return { ok: false, error: { kind: "invalid-file" } };
  }

  const trashed = await trashBuildFile(
    target.folder,
    target.kind,
    file,
    deps.trashItem,
  );
  return trashed.ok ? { ok: true } : trashed;
}
