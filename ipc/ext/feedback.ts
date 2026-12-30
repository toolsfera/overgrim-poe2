/**
 * Bug, sugestão ou elogio que a pessoa escreve no app. O processo principal envia para o site; a tela
 * mostra antes tudo o que vai. O formato é o que a API do site lê: mudou, sobe o `schema`.
 */
export const FEEDBACK_ROUTE = "/ext-api/feedback";
/** Erros da tela, que só ela vê, para o log. */
export const CLIENT_ERROR_ROUTE = "/ext-api/client-error";

/**
 * Para onde vai. `null` desliga o envio, e o botão só aparece no modo dev. Ponha o endereço
 * final, sem redirecionamento: um POST redirecionado perde o conteúdo.
 */
export const FEEDBACK_URL: string | null =
  "https://toolsfera.com/overgrim/poe2/api/project/feedback";

export const FEEDBACK_KINDS = ["bug", "idea", "praise"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_LIMITS = {
  messageMin: 10,
  message: 4000,
  contact: 120,
  area: 40,
  /** Em bytes, como o site conta. */
  itemText: 5120,
  log: 204_800,
  /** O log já dentro do JSON, onde cada quebra de linha e barra conta em dobro; o pedido vai até 300 KB. */
  logInJson: 230_000,
  /** Em bytes, o pedido inteiro da tela para o processo principal. */
  body: 900_000,
} as const;

/** O que a pessoa escreveu e escolheu. */
export interface FeedbackDraft {
  /** Nasce com o rascunho: o reenvio do mesmo não duplica no site. */
  id: string;
  kind: FeedbackKind;
  message: string;
  /** Janela que estava aberta. */
  area: string;
  contact: string;
  /** Só em elogio: pode sair no site. */
  canPublish: boolean;
  itemText: string;
  /** Vazio quando a pessoa não quis mandar. */
  log: string;
}

export interface FeedbackAppInfo {
  version: string;
  portable: boolean;
  gameData: string;
  os: string;
  appLanguage: string;
  gameLanguage: string;
  league: string;
}

export type FeedbackPayload = { schema: 1 } & FeedbackDraft & {
    app: FeedbackAppInfo;
  };

/** O que a tela mostra antes de enviar. */
export interface FeedbackPreview {
  ready: boolean;
  app: FeedbackAppInfo;
  log: string;
}

export type FeedbackResult =
  | { ok: true; code: string }
  | {
      ok: false;
      error: "not-ready" | "offline" | "invalid" | "busy" | "server";
      /** Só em `busy`: quando tentar de novo. */
      retryMinutes?: number;
    };

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** O rascunho conferido e cortado nos limites, ou `null`. */
export function readFeedbackDraft(raw: unknown): FeedbackDraft | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const draft = raw as Record<string, unknown>;
  const text = (key: string) =>
    typeof draft[key] === "string" ? draft[key].trim() : "";
  const kind = FEEDBACK_KINDS.find((key) => key === draft.kind);
  const message = text("message").slice(0, FEEDBACK_LIMITS.message);

  if (!kind || message.length < FEEDBACK_LIMITS.messageMin) {
    return null;
  }

  if (typeof draft.id !== "string" || !UUID.test(draft.id)) {
    return null;
  }

  return {
    id: draft.id,
    kind,
    message,
    area: text("area")
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, FEEDBACK_LIMITS.area),
    contact: text("contact").slice(0, FEEDBACK_LIMITS.contact),
    canPublish: kind === "praise" && draft.canPublish === true,
    itemText: head(text("itemText"), FEEDBACK_LIMITS.itemText),
    log: fitLog(text("log")),
  };
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** O fim do texto que cabe em `max` caracteres, começando numa linha inteira. */
export function tail(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }

  const cut = text.slice(-max);
  return cut.slice(cut.indexOf("\n") + 1);
}

function head(text: string, max: number): string {
  let cut = text.slice(0, max);

  while (bytes(cut) > max) {
    cut = cut.slice(0, -Math.ceil(cut.length / 20));
  }

  return cut;
}

/** O fim do log de hoje que o site aceita. */
export function fitLog(log: string): string {
  let cut = tail(log, FEEDBACK_LIMITS.log);

  while (
    bytes(cut) > FEEDBACK_LIMITS.log ||
    bytes(JSON.stringify(cut)) > FEEDBACK_LIMITS.logInJson
  ) {
    cut = tail(cut, Math.floor(cut.length * 0.9));
  }

  return cut;
}

/** Vazio, ou com cara de e-mail: o site recusa o relato inteiro por causa disto. */
export function isContactOk(contact: string): boolean {
  return (
    !contact.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.trim())
  );
}

/** "Depuração de atalhos" grava o teclado inteiro, de qualquer programa: isto não sai da memória. */
const KEYS = /\bdebug \[Shortcuts\] Key(?:down|up)\b/;
export function isKeyLine(line: string): boolean {
  return KEYS.test(line);
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Tira do log o que identifica a pessoa. `names`: usuário do Windows, conta e personagem. */
export function cleanLog(log: string, names: readonly string[] = []): string {
  let text = log
    .split("\n")
    .filter((line) => !isKeyLine(line))
    .join("\n")
    .replace(/([a-z]:[\\/]+users[\\/]+)[^\\/\r\n"']+/gi, "$1***")
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "***@***")
    .replace(/\bBearer\s+\S+/gi, "Bearer ***")
    .replace(
      /\b(poesessid|cf_clearance|authorization|(?:set-)?cookie|(?:access_|refresh_)?token|password|secret|api[_-]?key)(["']?\s*[=:]\s*["']?)(?!Bearer \*)[^\s"',;&]+/gi,
      "$1$2***",
    )
    .replace(/\b[0-9a-f]{32,}\b/gi, "***");

  // Nome curto apagaria pedaços de palavra comum.
  for (const name of names.filter((name) => name.trim().length >= 3)) {
    text = text.replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}])${escape(name.trim())}(?![\\p{L}\\p{N}])`,
        "giu",
      ),
      "***",
    );
  }

  return text;
}
