import { describe, expect, it } from "vitest";
import {
  deliverPrompt,
  MAX_PROMPT_ARG_CHARS,
} from "../../main/src/ext/ai-command/prompt-args";
import { AI_MODEL_PRESETS, aiProviderOf } from "../../ipc/ext/addon-settings";

describe("deliverPrompt", () => {
  it("sem marcador, o pedido vai no stdin", () => {
    expect(deliverPrompt(["-p"], "oi")).toEqual({
      ok: true,
      args: ["-p"],
      input: "oi",
    });
  });

  it("com marcador, o pedido vai no argumento e o stdin fica vazio", () => {
    expect(deliverPrompt(["--print", "{prompt}"], 'diga "OK"')).toEqual({
      ok: true,
      args: ["--print", 'diga "OK"'],
      input: "",
    });
  });

  it("recusa pedido grande demais para a linha de comando", () => {
    const result = deliverPrompt(
      ["{prompt}"],
      "x".repeat(MAX_PROMPT_ARG_CHARS + 1),
    );
    expect(result.ok).toBe(false);
  });
});

describe("aiProviderOf", () => {
  it("reconhece o executável com caminho e extensão", () => {
    expect(aiProviderOf("claude")).toBe("claude");
    expect(
      aiProviderOf("C:\\Users\\u\\AppData\\Local\\agy\\bin\\agy.exe"),
    ).toBe("gemini");
    expect(aiProviderOf("codex.cmd")).toBe("codex");
    expect(aiProviderOf("ollama")).toBeUndefined();
  });

  it("cada preset usa o comando do seu provedor", () => {
    for (const preset of AI_MODEL_PRESETS) {
      expect(aiProviderOf(preset.command)).toBe(preset.provider);
    }
  });
});
