import { err, ok, type Result } from "neverthrow";
import { poeWebApi } from "@/web/Config";
import { Host } from "@/web/background/IPC";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { TRADE_LOGIN_ROUTE } from "@ipc/ext/trade-login";

/** `login`: sem sessão no trade; `expired`: o anúncio mudou ou o código venceu (~5 min). */
export type TravelError =
  | { kind: "login" | "expired" | "rate-limit" }
  | { kind: "failed"; detail: string };

/**
 * O mesmo pedido do botão "Viajar para o refúgio" do site do trade, com a sessão do
 * jogador. Regras: um clique dele = um pedido. Nunca repetir, agendar nem chamar em
 * lote; é ação no jogo, e automatizá-la viola os termos da GGG.
 */
export async function travelToHideout(
  token: string,
): Promise<Result<null, TravelError>> {
  let response: Response;

  try {
    response = await Host.proxy(`${poeWebApi()}/api/trade2/whisper`, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({ token }),
    });
  } catch (error) {
    return err({ kind: "failed", detail: String(error) });
  }

  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    error?: { message?: string };
  } | null;

  if (response.ok && body?.success) {
    return ok(null);
  }

  if (response.status === 401 || response.status === 403) {
    return err({ kind: "login" });
  }

  if (response.status === 429) {
    return err({ kind: "rate-limit" });
  }

  if (response.status === 404) {
    return err({ kind: "expired" });
  }

  return err({
    kind: "failed",
    detail: body?.error?.message ?? `HTTP ${response.status}`,
  });
}

/** Janela com a página oficial de login; termina quando ela fecha. */
export async function openTradeLogin(): Promise<Result<null, TravelError>> {
  try {
    const response = await fetch(
      `${TRADE_LOGIN_ROUTE}?host=${encodeURIComponent(poeWebApi() ?? "")}`,
      { method: "POST", headers: { [EXT_CLIENT_HEADER]: "1" } },
    );

    if (response.ok) {
      return ok(null);
    }

    return err({ kind: "failed", detail: `HTTP ${response.status}` });
  } catch (error) {
    return err({ kind: "failed", detail: String(error) });
  }
}
