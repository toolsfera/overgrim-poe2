/**
 * Avisos que o dono do projeto escreve no painel do site. O workflow `project-status.yml` copia o
 * arquivo para a branch `status`, e o app lê de lá: quem usa o app só fala com o GitHub. Código puro e
 * sem imports: o main, o renderer e `dev/devtools/publish-notices.mjs` (que roda no Node) usam o mesmo.
 */
export const APP_NOTICES_ROUTE = "/ext-api/app-notices";

/** Sobe quando o formato muda: app antigo ignora avisos que não sabe ler. */
export const APP_NOTICES_SCHEMA = 1;
export const APP_NOTICES_LIMITS = {
  notices: 5,
  bytes: 32 * 1024,
  title: 120,
  text: 400,
} as const;

export type AppNoticeLevel = "info" | "attention" | "urgent";

export interface AppNotice {
  id: string;
  level: AppNoticeLevel;
  title: { pt: string; en: string };
  text: { pt: string; en: string };
  /** Só endereço do projeto; vazio = sem link. */
  url: string;
  /** Primeira e última versão do app que veem o aviso; vazio = sem limite. */
  since: string;
  until: string;
  /** ISO; vazio = até o dono tirar. */
  expiresAt: string;
}

const LEVELS: readonly string[] = ["info", "attention", "urgent"];
const VERSION = /^(?:\d{1,4}\.\d{1,4}\.\d{1,4})?$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** `https://site` e `https://site/...`, nunca `https://site.outro.com`. */
function isInside(homes: readonly string[], url: string): boolean {
  return (
    !/[\s\\]/.test(url) &&
    homes.some((home) => url === home || url.startsWith(`${home}/`))
  );
}

function bothLanguages(raw: unknown, limit: number) {
  if (!isRecord(raw)) {
    return null;
  }

  const { pt, en } = raw;

  if (typeof pt !== "string" || typeof en !== "string") {
    return null;
  }

  if (!pt.trim() || !en.trim()) {
    return null;
  }

  return { pt: pt.slice(0, limit), en: en.slice(0, limit) };
}

function readNotice(raw: unknown, homes: readonly string[]): AppNotice | null {
  if (!isRecord(raw)) {
    return null;
  }

  const { id, level, url, since, until, expiresAt } = raw;
  const title = bothLanguages(raw.title, APP_NOTICES_LIMITS.title);
  const text = bothLanguages(raw.text, APP_NOTICES_LIMITS.text);

  if (!title || !text) {
    return null;
  }

  if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id)) {
    return null;
  }

  if (typeof level !== "string" || !LEVELS.includes(level)) {
    return null;
  }

  if (typeof url !== "string" || (url && !isInside(homes, url))) {
    return null;
  }

  if (typeof since !== "string" || !VERSION.test(since)) {
    return null;
  }

  if (typeof until !== "string" || !VERSION.test(until)) {
    return null;
  }

  if (
    typeof expiresAt !== "string" ||
    (expiresAt && Number.isNaN(Date.parse(expiresAt)))
  ) {
    return null;
  }

  return {
    id,
    level: level as AppNoticeLevel,
    title,
    text,
    url,
    since,
    until,
    expiresAt,
  };
}

/**
 * Os avisos que passam na conferência; `null` se o arquivo não for deste formato. `homes` são os
 * endereços do projeto (`PROJECT_URLS`): um aviso nunca leva a pessoa para fora deles.
 */
export function readAppNotices(
  raw: unknown,
  homes: readonly string[],
): AppNotice[] | null {
  if (!isRecord(raw) || raw.schema !== APP_NOTICES_SCHEMA) {
    return null;
  }

  if (!Array.isArray(raw.notices)) {
    return null;
  }

  return raw.notices
    .slice(0, APP_NOTICES_LIMITS.notices)
    .flatMap((notice) => readNotice(notice, homes) ?? []);
}

/** A versão do jogo que o projeto viu sair, junto dos avisos; `null` se o arquivo não disser. */
export function readLatestGame(raw: unknown): string | null {
  if (!isRecord(raw) || raw.schema !== APP_NOTICES_SCHEMA) {
    return null;
  }

  const { game } = raw;
  return typeof game === "string" && /^\d+\.\d+\.\d+[a-z]?$/.test(game)
    ? game
    : null;
}

function compareVersions(left: string, right: string): number {
  // "0.2.0-beta.1" conta como 0.2.0.
  const [leftParts, rightParts] = [left, right].map((version) =>
    version.split("-")[0].split(".").map(Number),
  );
  const index = leftParts.findIndex((part, i) => part !== rightParts[i]);
  return index < 0 ? 0 : leftParts[index] - rightParts[index];
}

/** Os que valem para esta versão do app, agora. */
export function noticesFor(
  notices: AppNotice[],
  version: string,
  now: number,
): AppNotice[] {
  return notices.filter(
    ({ since, until, expiresAt }) =>
      (!since || compareVersions(version, since) >= 0) &&
      (!until || compareVersions(version, until) <= 0) &&
      (!expiresAt || Date.parse(expiresAt) > now),
  );
}
