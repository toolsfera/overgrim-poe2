import type {
  FeedbackPayload,
  FeedbackResult,
} from "../../../../ipc/ext/feedback";

const TIMEOUT_MS = 20_000;
const CODE = /^[\w-]{1,20}$/;
const WAIT_MINUTES = 60;

/** Manda para o site. Quem chama já mostrou à pessoa tudo o que está em `payload`. */
export async function sendFeedback(
  url: string | null,
  payload: FeedbackPayload,
  fetch: typeof globalThis.fetch,
): Promise<FeedbackResult> {
  if (!url) {
    return { ok: false, error: "not-ready" };
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // Num redirecionamento o conteúdo se perderia sem ninguém saber.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, error: "offline" };
  }

  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after"));
    return {
      ok: false,
      error: "busy",
      retryMinutes: seconds > 0 ? Math.ceil(seconds / 60) : WAIT_MINUTES,
    };
  }

  if (response.status === 400 || response.status === 413) {
    return { ok: false, error: "invalid" };
  }

  if (!response.ok) {
    return { ok: false, error: "server" };
  }

  // Uma página no lugar da resposta (site fora do ar, verificação de navegador) não é um envio.
  const body = (await response.json().catch(() => null)) as {
    code?: unknown;
  } | null;
  return typeof body?.code === "string" && CODE.test(body.code)
    ? { ok: true, code: body.code }
    : { ok: false, error: "server" };
}
