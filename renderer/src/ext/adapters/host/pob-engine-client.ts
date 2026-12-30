import { err, ok, type Result } from "neverthrow";
import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import {
  POB_ENGINE_ROUTE,
  type EngineBuild,
  type EngineQuery,
  type EngineResults,
  type PobEngineError,
  type PobEngineResponse,
} from "@ipc/ext/pob-engine";

export interface PobEngineFailure {
  kind: PobEngineError | "host-unreachable";
  detail?: string;
}

/** A abertura e a consulta têm, cada uma, até 20 s do lado do motor. */
const RESPONSE_TIMEOUT_MS = 45_000;

/** Uma pergunta ao motor do PoB instalado sobre esta build. */
export async function askPobEngine<Q extends EngineQuery>(
  build: EngineBuild,
  query: Q,
): Promise<Result<EngineResults[Q["op"]], PobEngineFailure>> {
  const signal = AbortSignal.timeout(RESPONSE_TIMEOUT_MS);

  try {
    const res = await fetch(POB_ENGINE_ROUTE, {
      method: "POST",
      signal,
      headers: {
        [EXT_CLIENT_HEADER]: "1",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ...build, query }),
    });

    if (!res.ok) {
      return err({ kind: "host-unreachable", detail: `HTTP ${res.status}` });
    }

    const answer = (await res.json()) as PobEngineResponse<Q["op"]>;
    return answer.ok
      ? ok(answer.result)
      : err({ kind: answer.error, detail: answer.detail });
  } catch (error) {
    return signal.aborted
      ? err({ kind: "timeout" })
      : err({ kind: "host-unreachable", detail: (error as Error).message });
  }
}
