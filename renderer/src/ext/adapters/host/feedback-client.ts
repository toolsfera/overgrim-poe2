import type { App } from "vue";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  CLIENT_ERROR_ROUTE,
  FEEDBACK_ROUTE,
  type FeedbackDraft,
  type FeedbackPreview,
  type FeedbackResult,
} from "@ipc/ext/feedback";

const headers = { [EXT_CLIENT_HEADER]: "1" };
export interface FeedbackScreen {
  character: string;
  lang: string;
}
const routeFor = ({ character, lang }: FeedbackScreen) =>
  `${FEEDBACK_ROUTE}?${new URLSearchParams({ character, lang }).toString()}`;

/** `null` fora do app (vitrine) ou com o processo principal antigo. */
export async function fetchFeedbackPreview(
  screen: FeedbackScreen,
): Promise<FeedbackPreview | null> {
  try {
    const response = await fetch(routeFor(screen), { headers });
    return response.ok ? ((await response.json()) as FeedbackPreview) : null;
  } catch {
    return null;
  }
}

export async function postFeedback(
  draft: FeedbackDraft,
  screen: FeedbackScreen,
): Promise<FeedbackResult> {
  try {
    const response = await fetch(routeFor(screen), {
      method: "POST",
      headers,
      body: JSON.stringify(draft),
    });
    return response.ok
      ? ((await response.json()) as FeedbackResult)
      : { ok: false, error: "server" };
  } catch {
    return { ok: false, error: "server" };
  }
}

const describe = (error: unknown) =>
  error instanceof Error ? (error.stack ?? error.message) : String(error);

/** Erro da tela só aparecia no console, que ninguém vê: agora vai também para o log do app. */
export function reportClientError(error: unknown, where?: string): void {
  const detail = describe(error);
  fetch(CLIENT_ERROR_ROUTE, {
    method: "POST",
    headers,
    body: JSON.stringify(where ? `[${where}] ${detail}` : detail),
  }).catch(() => undefined);
}

export function installErrorLog(app: App): void {
  app.config.errorHandler = (error) => {
    console.error(error);
    reportClientError(error);
  };
  window.addEventListener("error", (event) => {
    // Sem `error` é aviso do navegador (ResizeObserver), não defeito.
    if (event.error) {
      reportClientError(event.error);
    }
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportClientError(event.reason);
  });
}
