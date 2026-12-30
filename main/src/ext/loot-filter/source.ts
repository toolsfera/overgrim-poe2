import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  LOOT_FILTER_MAX_BYTES,
  type LootFilterSourceResponse,
  type LootFilterStyle,
} from "../../../../ipc/ext/loot-filter";

/** Upstream fixo: nunca vem da requisição. */
const REPO = "NeverSinkDev/NeverSink-Filter-for-PoE2";
const BRANCH = "main";
const COMMIT_URL = `https://api.github.com/repos/${REPO}/commits/${BRANCH}`;
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}`;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 15_000;

export interface LootFilterSourceDeps {
  cacheDir: string;
  /** Cópia embutida; aceita mais de um caminho (empacotado e dev), vale o primeiro que existir. */
  bundledPath: string | string[];
  fetch: typeof fetch;
  now: () => number;
}

interface Meta {
  sha: string | null;
  checkedAt: number;
  files: Partial<Record<LootFilterStyle, string>>;
}

function upstreamPath(style: LootFilterStyle): string {
  return style === "default"
    ? "NeverSink's filter 2 - 0-SOFT.filter"
    : `(STYLE) ${style.toUpperCase()}/NeverSink's filter 2 - 0-SOFT (${style}) .filter`;
}

function fileUrl(sha: string, style: LootFilterStyle): string {
  const encoded = upstreamPath(style)
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${RAW_BASE}/${sha}/${encoded}`;
}

async function timedFetch(
  deps: LootFilterSourceDeps,
  url: string,
  headers?: Record<string, string>,
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    ctrl.abort();
  }, TIMEOUT_MS);

  try {
    const res = await deps.fetch(url, { headers, signal: ctrl.signal });

    if (!res.ok) {
      throw new Error(`http ${res.status}`);
    }

    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function readMeta(dir: string): Promise<Meta> {
  try {
    const raw = JSON.parse(
      await readFile(path.join(dir, "meta.json"), "utf8"),
    ) as Partial<Meta>;
    return {
      sha: typeof raw.sha === "string" ? raw.sha : null,
      checkedAt: typeof raw.checkedAt === "number" ? raw.checkedAt : 0,
      files: raw.files && typeof raw.files === "object" ? raw.files : {},
    };
  } catch {
    return { sha: null, checkedAt: 0, files: {} };
  }
}

async function readCached(
  dir: string,
  style: LootFilterStyle,
): Promise<string | null> {
  try {
    return await readFile(path.join(dir, `${style}.filter`), "utf8");
  } catch {
    return null;
  }
}

function looksLikeFilter(text: string): boolean {
  return (
    text.includes("$type->") &&
    Buffer.byteLength(text, "utf8") <= LOOT_FILTER_MAX_BYTES
  );
}

async function readBundled(deps: LootFilterSourceDeps): Promise<string> {
  const paths = Array.isArray(deps.bundledPath)
    ? deps.bundledPath
    : [deps.bundledPath];
  let last: unknown;

  for (const candidatePath of paths) {
    try {
      return await readFile(candidatePath, "utf8");
    } catch (error) {
      last = error;
    }
  }

  throw last instanceof Error ? last : new Error("bundled filter not found");
}

/** Tenta rede (sha novo) e cache; `null` se nenhum dos dois serve o estilo. */
async function fromNetworkOrCache(
  deps: LootFilterSourceDeps,
  style: LootFilterStyle,
): Promise<Omit<LootFilterSourceResponse, "fellBackToDefault"> | null> {
  const meta = await readMeta(deps.cacheDir);
  const cached = await readCached(deps.cacheDir, style);
  const cachedSha = meta.files[style] ?? null;
  const fresh = deps.now() - meta.checkedAt < CHECK_INTERVAL_MS;

  if (cached !== null && cachedSha && fresh && meta.sha === cachedSha) {
    return { text: cached, sha: cachedSha, origin: "cache", style };
  }

  try {
    let sha = meta.sha;

    if (!fresh || !sha) {
      const res = await timedFetch(deps, COMMIT_URL, {
        "Accept": "application/vnd.github+json",
        "User-Agent": "overgrim",
      });
      const json = (await res.json()) as { sha?: unknown };

      if (typeof json.sha !== "string" || !/^[0-9a-f]{7,64}$/i.test(json.sha)) {
        throw new Error("bad sha");
      }

      sha = json.sha;
      meta.sha = sha;
      meta.checkedAt = deps.now();
    }

    if (cached !== null && cachedSha === sha) {
      await writeMeta(deps.cacheDir, meta);
      return { text: cached, sha, origin: "cache", style };
    }

    const res = await timedFetch(deps, fileUrl(sha, style), {
      "User-Agent": "overgrim",
    });
    const text = await res.text();

    if (!looksLikeFilter(text)) {
      throw new Error("invalid filter");
    }

    meta.files[style] = sha;
    await mkdir(deps.cacheDir, { recursive: true });
    await writeFile(path.join(deps.cacheDir, `${style}.filter`), text, "utf8");
    await writeMeta(deps.cacheDir, meta);
    return { text, sha, origin: "github", style };
  } catch {
    if (cached !== null) {
      return { text: cached, sha: cachedSha, origin: "cache", style };
    }

    return null;
  }
}

async function writeMeta(dir: string, meta: Meta): Promise<void> {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "meta.json"), JSON.stringify(meta), "utf8");
}

export async function getLootFilterSource(
  deps: LootFilterSourceDeps,
  style: LootFilterStyle,
): Promise<LootFilterSourceResponse> {
  const got = await fromNetworkOrCache(deps, style);

  if (got) {
    return { ...got, fellBackToDefault: false };
  }

  if (style !== "default") {
    const def = await fromNetworkOrCache(deps, "default");

    if (def) {
      return { ...def, fellBackToDefault: true };
    }
  }

  return {
    text: await readBundled(deps),
    sha: null,
    origin: "bundled",
    style: "default",
    fellBackToDefault: style !== "default",
  };
}
