import {
  AI_MAX_OUTPUT_BYTES,
  AI_MAX_PROMPT_CHARS,
  AI_RESEARCH_SECONDS,
  AI_RUN_ROUTE,
  type AiRunResponse,
} from "../../../../ipc/ext/ai";
import { parseJson, type Route } from "../http/router";
import { savedAddonSettings, type LoadConfig } from "../http/saved-config";
import { deliverPrompt } from "./prompt-args";
import { resolveCommand } from "./resolve-command";
import { runCommand, type SpawnFn } from "./run-command";

/** O comando vem sempre da config salva, nunca do pedido. */
export function aiCommandRoutes(
  loadConfig: LoadConfig,
  spawn?: SpawnFn,
): Route[] {
  return [
    {
      method: "POST",
      path: AI_RUN_ROUTE,
      handle: async ({ readText }) =>
        await runAi(
          await readText(AI_MAX_PROMPT_CHARS * 4 + 1024),
          loadConfig,
          spawn,
        ),
    },
  ];
}

async function runAi(
  body: string,
  loadConfig: LoadConfig,
  spawn?: SpawnFn,
): Promise<AiRunResponse> {
  const request = parseJson(body) as
    { prompt?: unknown; research?: unknown } | null | undefined;
  const prompt = request?.prompt;

  if (typeof prompt !== "string" || prompt.length > AI_MAX_PROMPT_CHARS) {
    return {
      ok: false,
      error: { kind: "bad-request", detail: "prompt must be a string" },
    };
  }

  const { ai } = await savedAddonSettings(loadConfig);

  if (!ai.enabled) {
    return { ok: false, error: { kind: "disabled" } };
  }

  if (!ai.command) {
    return { ok: false, error: { kind: "not-configured" } };
  }

  const delivery = deliverPrompt(ai.args, prompt);

  if (!delivery.ok) {
    return {
      ok: false,
      error: { kind: "bad-request", detail: delivery.detail },
    };
  }

  const { command, args } = resolveCommand(ai.command, delivery.args);
  const seconds =
    request?.research === true
      ? Math.max(ai.timeoutSeconds, AI_RESEARCH_SECONDS)
      : ai.timeoutSeconds;
  return await runCommand(
    {
      command,
      args,
      input: delivery.input,
      timeoutMs: 1000 * seconds,
      maxOutputBytes: AI_MAX_OUTPUT_BYTES,
    },
    spawn,
  );
}
