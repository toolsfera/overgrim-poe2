import { describe, expect, it } from "vitest";
import {
  AI_SETTINGS_FLAG,
  aiSettingForError,
  aiSettingFromFlag,
} from "./ai-settings-target";

describe("atalho de ajuste da IA", () => {
  it.each([
    ["disabled", "enabled"],
    ["not-configured", "command"],
    ["spawn-failed", "command"],
    ["exit-code", "args"],
    ["timeout", "timeout"],
  ] as const)("abre a opção certa para %s", (kind, expected) => {
    const target = aiSettingForError(kind);
    expect(target).toBe(expected);
    expect(aiSettingFromFlag(AI_SETTINGS_FLAG + target)).toBe(expected);
  });

  it("ignora flags alheias ou opções desconhecidas", () => {
    expect(aiSettingFromFlag("settings::widget=1")).toBeUndefined();
    expect(aiSettingFromFlag(AI_SETTINGS_FLAG + "other")).toBeUndefined();
    expect(aiSettingForError("host-unreachable")).toBeUndefined();
    expect(aiSettingForError("output-too-large")).toBeUndefined();
  });
});
