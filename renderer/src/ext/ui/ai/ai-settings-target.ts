import type { AiClientError } from "../../adapters/host/ai-client";

const AI_SETTINGS = ["enabled", "command", "args", "timeout"] as const;
export type AiSetting = (typeof AI_SETTINGS)[number];
export const AI_SETTINGS_FLAG = "settings::ai=";

export function aiSettingFromFlag(flag: string): AiSetting | undefined {
  if (!flag.startsWith(AI_SETTINGS_FLAG)) {
    return undefined;
  }

  const setting = flag.slice(AI_SETTINGS_FLAG.length);
  return AI_SETTINGS.find((candidate) => candidate === setting);
}

export function aiSettingForError(
  kind: AiClientError["kind"],
): AiSetting | undefined {
  switch (kind) {
    case "disabled":
      return "enabled";
    case "not-configured":
    case "spawn-failed":
      return "command";
    case "exit-code":
      return "args";
    case "timeout":
      return "timeout";
  }
}
