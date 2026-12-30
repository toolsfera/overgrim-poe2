import type { AiClientError } from "../../adapters/host/ai-client";
import { aiAnswerText } from "../../core/ai/contextual-answer";
import type { useExtI18n } from "../i18n";

export function aiErrorMessage(
  error: AiClientError,
  t: ReturnType<typeof useExtI18n>["t"],
): string {
  const key = `settings.ai.result.${error.kind}`;

  switch (error.kind) {
    case "bad-request":
    case "spawn-failed":
    case "host-unreachable":
      return t(key, [error.detail]);
    case "timeout":
      return t(key, [error.seconds]);
    case "exit-code":
      return t(key, [error.code ?? "?", aiAnswerText(error.stderr, 200)]);
    default:
      return t(key);
  }
}
