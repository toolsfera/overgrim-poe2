import { describe, expect, it } from "vitest";
import {
  resolveCommand,
  type ResolveEnv,
} from "../../main/src/ext/ai-command/resolve-command";

const NPM = "C:\\Users\\u\\AppData\\Roaming\\npm";
const NODE = "C:\\Program Files\\nodejs\\node.exe";
const SHIM = `@ECHO off
endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*`;

function sys(files: Record<string, string>): ResolveEnv {
  return {
    platform: "win32",
    env: {
      PATH: `${NPM};C:\\Program Files\\nodejs`,
      PATHEXT: ".COM;.EXE;.BAT;.CMD",
    },
    exists: (file) => file in files,
    readText: (file) => files[file] ?? "",
  };
}

describe("comando da IA no Windows", () => {
  it("atalho .cmd do npm vira node + script, sem shell", () => {
    const out = resolveCommand(
      "codex",
      ["exec", "-m", "x"],
      sys({ [`${NPM}\\codex.cmd`]: SHIM, [NODE]: "" }),
    );
    expect(out).toEqual({
      command: NODE,
      args: [
        `${NPM}\\node_modules\\@openai\\codex\\bin\\codex.js`,
        "exec",
        "-m",
        "x",
      ],
    });
  });

  it("executável de verdade fica como está, com o caminho achado", () => {
    const out = resolveCommand(
      "claude",
      [],
      sys({ [`${NPM}\\claude.exe`]: "", [`${NPM}\\claude.cmd`]: SHIM }),
    );
    expect(out).toEqual({ command: `${NPM}\\claude.exe`, args: [] });
  });

  it("não acha, .cmd que não é do npm ou outro sistema: devolve como veio", () => {
    expect(resolveCommand("nada", ["a"], sys({}))).toEqual({
      command: "nada",
      args: ["a"],
    });
    expect(
      resolveCommand("tool", [], sys({ [`${NPM}\\tool.cmd`]: "echo oi" })),
    ).toEqual({ command: "tool", args: [] });
    expect(
      resolveCommand("codex", [], { ...sys({}), platform: "linux" }),
    ).toEqual({ command: "codex", args: [] });
  });
});
