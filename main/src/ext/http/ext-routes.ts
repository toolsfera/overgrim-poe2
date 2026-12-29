import type { IncomingMessage, Server, ServerResponse } from "http";
import type { AddressInfo } from "net";
import {
  AI_MAX_OUTPUT_BYTES,
  AI_MAX_PROMPT_CHARS,
  AI_RESEARCH_SECONDS,
  AI_RUN_ROUTE,
  EXT_API_PREFIX,
  type AiRunResponse,
} from "../../../../ipc/ext/ai";
import { readAddonSettings } from "../../../../ipc/ext/addon-settings";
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
import {
  listBuildFiles,
  readBuildFile,
  resolveBuildFolder,
  trashBuildFile,
} from "../build-files/build-files";
import { detectPobBuildsFolder } from "../build-files/detect-pob";
import { readCampaignLog } from "../build-files/campaign-log";
import { CAMPAIGN_LOG_ROUTE } from "../../../../ipc/ext/campaign-log";
import { readCurrentCharacter } from "../build-files/current-character";
import { CURRENT_CHARACTER_ROUTE } from "../../../../ipc/ext/current-character";
import {
  POB_APP_CLOSE_ROUTE,
  POB_APP_FORCE_PARAM,
  POB_APP_OPEN_ROUTE,
  POB_APP_ROUTE,
  type PobAppResponse,
} from "../../../../ipc/ext/pob-app";
import type { LocalFunction } from "../dev/local-function";
import {
  closePobApp,
  openPobApp,
  pobAppStatus,
  type PobAppOptions,
} from "../pob-app/pob-app";
import {
  POB_ENGINE_MAX_BYTES,
  POB_ENGINE_ROUTE,
  readEngineBuild,
  readEngineQuery,
  type PobEngineResponse,
} from "../../../../ipc/ext/pob-engine";
import type {
  CharacterImports,
  PobImport,
} from "../pob-engine/character-import";
import { findPobEngine, type PobEngine } from "../pob-engine/engine";
import { runCommand, type SpawnFn } from "../ai-command/run-command";
import { resolveCommand } from "../ai-command/resolve-command";
import { deliverPrompt } from "../ai-command/prompt-args";
import { appOrigins, isTrustedAppRequest } from "./request-guard";
import {
  isToolStorageKey,
  TOOL_STORAGE_MAX_BYTES,
  TOOL_STORAGE_ROUTE,
} from "../../../../ipc/ext/tool-storage";
import type { ToolStorage } from "./tool-storage";
import {
  GAME_DATA_APPLY_ROUTE,
  GAME_DATA_CHECK_ROUTE,
  GAME_DATA_ROUTE,
  type GameDataStatus,
} from "../../../../ipc/ext/game-data";
import {
  DISK_USAGE_ROUTE,
  type DiskUsage,
} from "../../../../ipc/ext/disk-usage";
import { APP_NOTICES_ROUTE } from "../../../../ipc/ext/app-notices";
import {
  CLIENT_ERROR_ROUTE,
  FEEDBACK_LIMITS,
  FEEDBACK_ROUTE,
} from "../../../../ipc/ext/feedback";
import type { Feedback } from "../feedback/routes";
import type { AppNoticeStore } from "../app-notices/store";
import type { GameDataStore } from "../game-data/store";
import type { InstalledGame } from "../game-data/installed-game";
import {
  GAME_FILES_ROUTE,
  type GameFilesResponse,
} from "../../../../ipc/ext/game-language";
import { hasClientLog, readGameLanguage } from "../game-language/read";
import {
  isTradeHost,
  TRADE_LOGIN_ROUTE,
  type TradeHost,
} from "../../../../ipc/ext/trade-login";
import {
  isLootFilterStyle,
  LOOT_FILTER_MAX_BYTES,
  LOOT_FILTER_SOURCE_ROUTE,
  LOOT_FILTER_OPEN_FOLDER_ROUTE,
  LOOT_FILTER_WRITE_ROUTE,
  type LootFilterBlockedResponse,
  type LootFilterWriteResponse,
} from "../../../../ipc/ext/loot-filter";
import {
  getLootFilterSource,
  type LootFilterSourceDeps,
} from "../loot-filter/source";
import { mkdir } from "node:fs/promises";
import {
  lootFilterFolder,
  LootFilterWriteError,
  syncLootFilterSounds,
  usesCustomSounds,
  writeLootFilter,
} from "../loot-filter/write";

export interface ExtRoutesDeps {
  /** Conteúdo atual do arquivo de config do EE2 (JSON), ou `null` se não existe. */
  loadConfig: () => Promise<string | null>;
  /** Pasta Documentos do usuário (no app, `app.getPath("documents")`). */
  documentsDir: () => string;
  devServerUrl?: string;
  localFunction?: LocalFunction;
  spawn?: SpawnFn;
  toolStorage?: ToolStorage;
  /** Dados do jogo que o app troca sem reinstalar, e a versão instalada pelo log. */
  gameData?: GameDataStore;
  installedGame?: InstalledGame;
  /** Bug, sugestão e elogio, e os erros da tela para o log. */
  feedback?: Feedback;
  /** Avisos do dono do projeto. */
  appNotices?: AppNoticeStore;
  /** Quanto o app ocupa no disco. */
  diskUsage?: () => Promise<DiskUsage>;
  /** Manda um arquivo para a lixeira (no app, `shell.trashItem`). */
  trashItem?: (fullPath: string) => Promise<void>;
  /** Motor de cálculo do PoB instalado, num processo à parte. */
  pobEngine?: Pick<PobEngine, "ask" | "importCharacter">;
  /** O personagem que o PoB baixou e a pessoa ainda não salvou. */
  characterImports?: Pick<CharacterImports, "latest" | "target">;
  /** Abre uma pasta no Explorer (no app, `shell.openPath`). */
  openFolder?: (folder: string) => Promise<void>;
  /** Abre a página oficial de login do trade; termina quando a janela fecha. */
  openTradeLogin?: (host: TradeHost) => Promise<void>;
  /** Gerador de filtros: cache em disco e cópia embutida do filtro base. */
  lootFilter?: Pick<LootFilterSourceDeps, "cacheDir" | "bundledPath"> &
    Partial<Pick<LootFilterSourceDeps, "fetch" | "now">> & {
      /** Pastas candidatas com os sons próprios (empacotado e dev); vale a primeira que existe. */
      soundDirs?: string[];
      /** Nos perfis dev, filtros e sons ficam em Documentos do próprio perfil. */
      documentsDir?: string;
    };
}

/**
 * Rotas HTTP do addon, em `/ext-api/`. Ficam no mesmo servidor do EE2 (que já serve
 * `/config` e `/uploads`), então não mudam o protocolo de eventos do upstream.
 */
export function addExtRoutes(server: Server, deps: ExtRoutesDeps): void {
  server.addListener("request", (req, res) => {
    if (!req.url?.startsWith(EXT_API_PREFIX)) return;
    void handle(server, deps, req, res).catch((e: unknown) => {
      if (!res.headersSent) sendJson(res, 500, { error: String(e) });
    });
  });
}

async function handle(
  server: Server,
  deps: ExtRoutesDeps,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const port = (server.address() as AddressInfo | null)?.port ?? 0;
  if (!isTrustedAppRequest(req, appOrigins(port, deps.devServerUrl))) {
    sendJson(res, 403, { error: "forbidden" });
    return;
  }

  const url = new URL(req.url ?? "/", "http://app");
  if (url.pathname.startsWith(TOOL_STORAGE_ROUTE) && deps.toolStorage) {
    const key = url.pathname.slice(TOOL_STORAGE_ROUTE.length);
    if (isToolStorageKey(key)) {
      if (req.method === "GET") {
        const stored = await deps.toolStorage.read(key);
        if (stored) sendJson(res, 200, stored);
        else {
          // Nada salvo ainda é o normal: um 404 encheria o console de erro falso.
          res.statusCode = 204;
          res.end();
        }
        return;
      }
      if (req.method === "PUT") {
        const body = await readBody(req, TOOL_STORAGE_MAX_BYTES);
        if (body === null) return;
        try {
          JSON.parse(body);
        } catch {
          sendJson(res, 400, { error: "invalid-json" });
          return;
        }
        await deps.toolStorage.write(key, body);
        res.statusCode = 204;
        res.end();
        return;
      }
    }
  }
  if (
    url.pathname === TRADE_LOGIN_ROUTE &&
    req.method === "POST" &&
    deps.openTradeLogin
  ) {
    const host = url.searchParams.get("host");
    if (!isTradeHost(host)) {
      sendJson(res, 400, { error: "invalid-host" });
      return;
    }
    await deps.openTradeLogin(host);
    sendJson(res, 200, { ok: true });
    return;
  }
  if (deps.gameData && url.pathname.startsWith(GAME_DATA_ROUTE)) {
    const status = await gameDataStatus(deps, deps.gameData, url, req.method);
    sendJson(res, status ? 200 : 404, status ?? { error: "not-found" });
    return;
  }
  if (
    url.pathname === APP_NOTICES_ROUTE &&
    req.method === "GET" &&
    deps.appNotices
  ) {
    // Mesma chave dos dados do jogo: quem desligou não quer pedido sozinho para o GitHub.
    const config = readExtKey(await deps.loadConfig());
    if (readAddonSettings(config).autoGameData)
      await deps.appNotices.checkIfDue();
    sendJson(res, 200, deps.appNotices.current());
    return;
  }
  if (
    url.pathname === DISK_USAGE_ROUTE &&
    req.method === "GET" &&
    deps.diskUsage
  ) {
    sendJson(res, 200, await deps.diskUsage());
    return;
  }
  if (url.pathname === FEEDBACK_ROUTE && deps.feedback) {
    const screen = {
      character: url.searchParams.get("character") ?? "",
      appLanguage: url.searchParams.get("lang") ?? "",
    };
    if (req.method === "GET") {
      const config = await deps.loadConfig();
      sendJson(res, 200, deps.feedback.preview(config, screen));
      return;
    }
    if (req.method === "POST") {
      const body = await readBody(req, FEEDBACK_LIMITS.body);
      if (body === null) return;
      const config = await deps.loadConfig();
      sendJson(
        res,
        200,
        await deps.feedback.send(config, screen, parseJson(body)),
      );
      return;
    }
  }
  if (
    url.pathname === CLIENT_ERROR_ROUTE &&
    req.method === "POST" &&
    deps.feedback
  ) {
    const message = parseJson((await readBody(req, 64 * 1024)) ?? "");
    if (typeof message === "string") deps.feedback.clientError(message);
    res.statusCode = 204;
    res.end();
    return;
  }
  if (url.pathname === GAME_FILES_ROUTE && req.method === "GET") {
    const { gameConfig, clientLog } = JSON.parse(
      (await deps.loadConfig()) ?? "{}",
    ) as { gameConfig?: unknown; clientLog?: unknown };
    sendJson(res, 200, {
      ...(await readGameLanguage(gameConfig, deps.documentsDir())),
      logFound: await hasClientLog(clientLog),
    } satisfies GameFilesResponse);
    return;
  }
  if (url.pathname === AI_RUN_ROUTE && req.method === "POST") {
    sendJson(res, 200, await runAi(deps, req));
    return;
  }
  if (url.pathname === BUILD_FILES_ROUTE && req.method === "GET") {
    sendJson(res, 200, await listFiles(deps, url));
    return;
  }
  if (url.pathname === BUILD_FILE_READ_ROUTE && req.method === "GET") {
    sendJson(res, 200, await readFile(deps, url));
    return;
  }
  if (url.pathname === BUILD_FILE_TRASH_ROUTE && req.method === "POST") {
    sendJson(res, 200, await trashFile(deps, url));
    return;
  }
  if (url.pathname === POB_APP_ROUTE && req.method === "GET") {
    sendJson(res, 200, await pobAppStatus(await pobAppOptions(deps)));
    return;
  }
  if (url.pathname === POB_APP_OPEN_ROUTE && req.method === "POST") {
    const opts = await pobAppOptions(deps);
    const force = url.searchParams.get(POB_APP_FORCE_PARAM) === "1";
    const local = deps.localFunction
      ? await deps.localFunction<PobAppResponse>(
          "pob-open",
          { ...opts, force },
          { timeoutMs: 60_000 },
        )
      : null;
    sendJson(res, 200, local ?? (await openPobApp(opts)));
    return;
  }
  if (url.pathname === POB_APP_CLOSE_ROUTE && req.method === "POST") {
    sendJson(res, 200, await closePobApp(await pobAppOptions(deps)));
    return;
  }
  if (
    url.pathname === POB_ENGINE_ROUTE &&
    req.method === "POST" &&
    deps.pobEngine
  ) {
    const body = await readBody(req, POB_ENGINE_MAX_BYTES);
    if (body === null) return;
    const answer = await askPobEngine(deps, deps.pobEngine, body);
    sendJson(res, answer ? 200 : 400, answer ?? { error: "invalid-query" });
    return;
  }
  if (url.pathname === CURRENT_CHARACTER_ROUTE && req.method === "GET") {
    sendJson(
      res,
      200,
      await readCurrentCharacter(readLogConfig(await deps.loadConfig())),
    );
    return;
  }
  if (url.pathname === CAMPAIGN_LOG_ROUTE && req.method === "GET") {
    sendJson(
      res,
      200,
      await readCampaignLog(readLogConfig(await deps.loadConfig())),
    );
    return;
  }
  if (
    url.pathname === LOOT_FILTER_SOURCE_ROUTE &&
    req.method === "GET" &&
    deps.lootFilter
  ) {
    const style = url.searchParams.get("style") ?? "default";
    if (!isLootFilterStyle(style)) {
      sendJson(res, 400, { error: "invalid-style" });
      return;
    }
    sendJson(
      res,
      200,
      await getLootFilterSource(
        {
          fetch: globalThis.fetch,
          now: () => Date.now(),
          ...deps.lootFilter,
        },
        style,
      ),
    );
    return;
  }
  if (url.pathname === LOOT_FILTER_WRITE_ROUTE && req.method === "POST") {
    // O corpo pode chegar a 2 MiB de filtro; o resto é margem do JSON.
    const body = await readBody(req, LOOT_FILTER_MAX_BYTES * 2 + 1024);
    if (body === null) return;
    let parsed: { name?: unknown; content?: unknown };
    try {
      parsed = JSON.parse(body) as { name?: unknown; content?: unknown };
    } catch {
      sendJson(res, 400, { error: "invalid-json" });
      return;
    }
    const documentsDir = deps.lootFilter?.documentsDir ?? deps.documentsDir();
    try {
      const filterPath = await writeLootFilter(
        documentsDir,
        parsed.name,
        parsed.content,
      );
      const response: LootFilterWriteResponse = { path: filterPath };
      const soundDirs = deps.lootFilter?.soundDirs ?? [];
      if (soundDirs.length && usesCustomSounds(String(parsed.content))) {
        try {
          response.soundsCopied = await syncLootFilterSounds(
            documentsDir,
            soundDirs,
          );
        } catch {
          response.soundsFailed = true;
        }
      }
      sendJson(res, 200, response);
    } catch (e) {
      if (e instanceof LootFilterWriteError) {
        // `appPath`: o executável que o usuário precisa liberar no Windows.
        if (e.message === "blocked") {
          sendJson(res, 403, {
            error: "blocked",
            folder: lootFilterFolder(documentsDir),
            appPath: process.execPath,
          } satisfies LootFilterBlockedResponse);
        } else sendJson(res, 400, { error: e.message });
        return;
      }
      throw e;
    }
    return;
  }
  if (
    url.pathname === LOOT_FILTER_OPEN_FOLDER_ROUTE &&
    req.method === "POST" &&
    deps.openFolder
  ) {
    const folder = lootFilterFolder(
      deps.lootFilter?.documentsDir ?? deps.documentsDir(),
    );
    await mkdir(folder, { recursive: true });
    await deps.openFolder(folder);
    sendJson(res, 200, { folder });
    return;
  }
  sendJson(res, 404, { error: "not-found" });
}

async function gameDataStatus(
  deps: ExtRoutesDeps,
  store: GameDataStore,
  url: URL,
  method: string | undefined,
): Promise<GameDataStatus | null> {
  const config = await deps.loadConfig();
  if (method === "POST" && url.pathname === GAME_DATA_CHECK_ROUTE)
    await store.check();
  else if (method === "POST" && url.pathname === GAME_DATA_APPLY_ROUTE)
    await store.apply();
  else if (method === "GET" && url.pathname === GAME_DATA_ROUTE) {
    // Sem esperar: a tela mostra o que já se sabe e pergunta de novo depois.
    if (readAddonSettings(readExtKey(config)).autoGameData) {
      void store.checkIfDue();
      void deps.appNotices?.checkIfDue();
    }
  } else return null;
  const installed = await deps.installedGame?.read(readLogConfig(config));
  return {
    installed: installed ?? null,
    latest: deps.appNotices?.latestGame() ?? null,
    ...store.status(),
  };
}

async function runAi(
  deps: ExtRoutesDeps,
  req: IncomingMessage,
): Promise<AiRunResponse> {
  const body = await readBody(req, AI_MAX_PROMPT_CHARS * 4 + 1024);
  let prompt: unknown;
  let research = false;
  try {
    const request = JSON.parse(body ?? "") as {
      prompt?: unknown;
      research?: unknown;
    };
    prompt = request.prompt;
    research = request.research === true;
  } catch {
    prompt = undefined;
  }
  if (typeof prompt !== "string" || prompt.length > AI_MAX_PROMPT_CHARS) {
    return {
      ok: false,
      error: { kind: "bad-request", detail: "prompt must be a string" },
    };
  }

  const ai = readAddonSettings(readExtKey(await deps.loadConfig())).ai;
  if (!ai.enabled) return { ok: false, error: { kind: "disabled" } };
  if (!ai.command) return { ok: false, error: { kind: "not-configured" } };

  const delivery = deliverPrompt(ai.args, prompt);
  if (!delivery.ok) {
    return {
      ok: false,
      error: { kind: "bad-request", detail: delivery.detail },
    };
  }
  const { command, args } = resolveCommand(ai.command, delivery.args);
  return await runCommand(
    {
      command,
      args,
      input: delivery.input,
      timeoutMs:
        1000 *
        (research
          ? Math.max(ai.timeoutSeconds, AI_RESEARCH_SECONDS)
          : ai.timeoutSeconds),
      maxOutputBytes: AI_MAX_OUTPUT_BYTES,
    },
    deps.spawn,
  );
}

async function buildFolder(
  deps: ExtRoutesDeps,
  url: URL,
): Promise<{ kind: BuildFileKind; folder: string } | null> {
  const kind = url.searchParams.get("kind");
  if (kind !== "pob" && kind !== "plan") return null;
  const settings = readAddonSettings(readExtKey(await deps.loadConfig()));
  // Sem pasta configurada, o PoB pode estar em Documentos ou numa instalação portátil.
  if (kind === "pob" && !settings.buildChecker.pobFolder) {
    return { kind, folder: await detectPobBuildsFolder(deps.documentsDir()) };
  }
  return {
    kind,
    folder: resolveBuildFolder(
      kind,
      settings.buildChecker,
      deps.documentsDir(),
    ),
  };
}

async function listFiles(
  deps: ExtRoutesDeps,
  url: URL,
): Promise<BuildFilesListResponse> {
  const target = await buildFolder(deps, url);
  if (!target) return { ok: false, error: { kind: "invalid-file" } };
  const listed = await listBuildFiles(target.folder, target.kind);
  if (!listed.ok) return listed;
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
  deps: ExtRoutesDeps,
  { folder, kind }: { folder: string; kind: BuildFileKind },
  files: readonly BuildFileEntry[],
): Promise<{ file: string; pobDir: string; found: PobImport } | null> {
  if (kind !== "pob" || !deps.characterImports || !deps.pobEngine) return null;
  if (process.platform !== "win32") return null;
  const pobDir = await findPobEngine(await pobAppOptions(deps));
  const found = pobDir && (await deps.characterImports.latest(pobDir));
  if (!found) return null;
  const entry = await deps.characterImports.target(
    files,
    found,
    async (file) => {
      const read = await readBuildFile(folder, kind, file);
      return read.ok ? read.value : null;
    },
  );
  return entry && { file: entry.file, pobDir, found };
}

async function readFile(
  deps: ExtRoutesDeps,
  url: URL,
): Promise<BuildFileReadResponse> {
  const target = await buildFolder(deps, url);
  const file = url.searchParams.get("file");
  if (!target || !file) return { ok: false, error: { kind: "invalid-file" } };
  const read = await readBuildFile(target.folder, target.kind, file);
  if (!read.ok) return read;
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

/** Onde procurar o PoB: instalação padrão e, se configurada, a pasta de builds portátil. */
async function pobAppOptions(deps: ExtRoutesDeps): Promise<PobAppOptions> {
  const settings = readAddonSettings(readExtKey(await deps.loadConfig()));
  return {
    appData: process.env.APPDATA,
    localAppData: process.env.LOCALAPPDATA,
    pobFolder: settings.buildChecker.pobFolder || undefined,
  };
}

/** `null` quando o pedido não é uma pergunta conhecida. */
async function askPobEngine(
  deps: ExtRoutesDeps,
  engine: Pick<PobEngine, "ask">,
  body: string,
): Promise<PobEngineResponse | null> {
  let request: { query?: unknown } | null;
  try {
    request = JSON.parse(body) as { query?: unknown } | null;
  } catch {
    return null;
  }
  const query = readEngineQuery(request?.query);
  const build = readEngineBuild(request);
  if (!query || !build) return null;
  if (process.platform !== "win32") return { ok: false, error: "unsupported" };
  const pobDir = await findPobEngine(await pobAppOptions(deps));
  if (!pobDir) return { ok: false, error: "not-found" };
  return await engine.ask(pobDir, build, query);
}

/** Só arquivos do PoB: a pasta de planos é do próprio jogo. */
async function trashFile(
  deps: ExtRoutesDeps,
  url: URL,
): Promise<BuildFileTrashResponse> {
  const target = await buildFolder(deps, url);
  const file = url.searchParams.get("file");
  if (!target || target.kind !== "pob" || !file || !deps.trashItem)
    return { ok: false, error: { kind: "invalid-file" } };
  const trashed = await trashBuildFile(
    target.folder,
    target.kind,
    file,
    deps.trashItem,
  );
  return trashed.ok ? { ok: true } : trashed;
}

/** Opções de log do EE2 na config salva; sem config ou inválida, log desligado. */
function readLogConfig(contents: string | null): {
  readClientLog: boolean;
  clientLog: string | null;
} {
  try {
    const cfg = JSON.parse(contents ?? "{}") as {
      readClientLog?: unknown;
      clientLog?: unknown;
    };
    return {
      readClientLog: cfg.readClientLog === true,
      clientLog: typeof cfg.clientLog === "string" ? cfg.clientLog : null,
    };
  } catch {
    return { readClientLog: false, clientLog: null };
  }
}

/** A chave `ext` da config salva; qualquer problema vira `undefined` (= padrões). */
function readExtKey(contents: string | null): unknown {
  if (!contents) return undefined;
  try {
    return (JSON.parse(contents) as { ext?: unknown }).ext;
  } catch {
    return undefined;
  }
}

/** Lê o corpo inteiro; `null` se passar do limite (a conexão é encerrada). */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function readBody(
  req: IncomingMessage,
  maxBytes: number,
): Promise<string | null> {
  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", () => {
      resolve(null);
    });
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}
