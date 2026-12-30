import {
  CAMPAIGN_LOG_ROUTE,
  type CampaignLogResponse,
} from "@ipc/ext/campaign-log";
import { err, ok, type Result } from "neverthrow";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  BUILD_FILE_READ_ROUTE,
  BUILD_FILE_TRASH_ROUTE,
  BUILD_FILES_ROUTE,
  type BuildFileEntry,
  type BuildFileKind,
  type BuildFileReadResponse,
  type BuildFileTrashResponse,
  type BuildFilesError,
  type BuildFilesListResponse,
} from "@ipc/ext/build-files";
import {
  POB_APP_CLOSE_ROUTE,
  POB_APP_FORCE_PARAM,
  POB_APP_OPEN_ROUTE,
  POB_APP_ROUTE,
  type PobAppResponse,
} from "@ipc/ext/pob-app";
import {
  CURRENT_CHARACTER_ROUTE,
  type CurrentCharacterResponse,
} from "@ipc/ext/current-character";

export type BuildFilesClientError =
  BuildFilesError | { kind: "host-unreachable"; detail: string };

export interface BuildFileList {
  folder: string;
  files: BuildFileEntry[];
}

/** Arquivos de build na pasta configurada (ou padrão), do mais recente ao mais antigo. */
export async function listBuildFiles(
  kind: BuildFileKind,
): Promise<Result<BuildFileList, BuildFilesClientError>> {
  const body = await getJson<BuildFilesListResponse>(
    `${BUILD_FILES_ROUTE}?kind=${kind}`,
  );

  if (body.isErr()) {
    return err(body.error);
  }

  return body.value.ok
    ? ok({ folder: body.value.folder, files: body.value.files })
    : err(body.value.error);
}

export async function readBuildFile(
  kind: BuildFileKind,
  file: string,
): Promise<Result<string, BuildFilesClientError>> {
  const query = new URLSearchParams({ kind, file });
  const body = await getJson<BuildFileReadResponse>(
    `${BUILD_FILE_READ_ROUTE}?${query}`,
  );

  if (body.isErr()) {
    return err(body.error);
  }

  return body.value.ok ? ok(body.value.contents) : err(body.value.error);
}

/** Manda um arquivo do PoB para a lixeira do sistema. */
export async function trashBuildFile(
  kind: BuildFileKind,
  file: string,
): Promise<Result<null, BuildFilesClientError>> {
  const query = new URLSearchParams({ kind, file });
  const body = await getJson<BuildFileTrashResponse>(
    `${BUILD_FILE_TRASH_ROUTE}?${query}`,
    "POST",
  );

  if (body.isErr()) {
    return err(body.error);
  }

  return body.value.ok ? ok(null) : err(body.value.error);
}

/** Path of Building instalado: situação, abrir e fechar (como o X da janela). */
export async function pobApp(
  action: "status" | "open" | "close",
  opts: { force?: boolean } = {},
): Promise<
  Result<PobAppResponse, { kind: "host-unreachable"; detail: string }>
> {
  if (action === "status") {
    return await getJson<PobAppResponse>(POB_APP_ROUTE);
  }

  if (action === "close") {
    return await getJson<PobAppResponse>(POB_APP_CLOSE_ROUTE, "POST");
  }

  const query = opts.force ? `?${POB_APP_FORCE_PARAM}=1` : "";
  // Abrir pode incluir a atualização do personagem, que espera o PoB baixar.
  return await getJson<PobAppResponse>(
    POB_APP_OPEN_ROUTE + query,
    "POST",
    OPEN_TIMEOUT_MS,
  );
}

/** O que o log do jogo já contou da campanha (só com a leitura do log ligada). */
export async function fetchCampaignLog(): Promise<
  Result<CampaignLogResponse, { kind: "host-unreachable"; detail: string }>
> {
  return await getJson<CampaignLogResponse>(CAMPAIGN_LOG_ROUTE);
}

/** Personagem em jogo pelo fim do log do jogo (só com a leitura do log ligada). */
export async function fetchCurrentCharacter(): Promise<
  Result<CurrentCharacterResponse, { kind: "host-unreachable"; detail: string }>
> {
  return await getJson<CurrentCharacterResponse>(CURRENT_CHARACTER_ROUTE);
}

/** O app responde em milésimos: sem resposta nisto, a tela diz o que houve em vez de girar. */
const TIMEOUT_MS = 15_000;
const OPEN_TIMEOUT_MS = 70_000;

async function getJson<T>(
  url: string,
  method: "GET" | "POST" = "GET",
  timeoutMs = TIMEOUT_MS,
): Promise<Result<T, { kind: "host-unreachable"; detail: string }>> {
  try {
    const res = await fetch(url, {
      method,
      headers: { [EXT_CLIENT_HEADER]: "1" },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      return err({ kind: "host-unreachable", detail: `HTTP ${res.status}` });
    }

    return ok((await res.json()) as T);
  } catch (error) {
    return err({ kind: "host-unreachable", detail: (error as Error).message });
  }
}
