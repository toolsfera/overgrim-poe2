import { err, ok, type Result } from "neverthrow";
import {
  AI_RUN_ROUTE,
  EXT_CLIENT_HEADER,
  type AiRunError,
  type AiRunResponse,
} from "@ipc/ext/ai";

export type AiClientError =
  AiRunError | { kind: "host-unreachable"; detail: string };

/**
 * Pede uma resposta ao programa de IA configurado. O processo main lê o comando da
 * config salva; aqui só vai o texto do pedido.
 */
export async function runAi(
  prompt: string,
  { research = false } = {},
): Promise<Result<string, AiClientError>> {
  let body: AiRunResponse;

  try {
    const res = await fetch(AI_RUN_ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json", [EXT_CLIENT_HEADER]: "1" },
      body: JSON.stringify(research ? { prompt, research } : { prompt }),
    });

    if (!res.ok) {
      return err({ kind: "host-unreachable", detail: `HTTP ${res.status}` });
    }

    body = (await res.json()) as AiRunResponse;
  } catch (error) {
    return err({ kind: "host-unreachable", detail: (error as Error).message });
  }

  return body.ok ? ok(body.output) : err(body.error);
}
