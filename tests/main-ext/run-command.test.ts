import { describe, expect, it } from "vitest";
import { runCommand } from "../../main/src/ext/ai-command/run-command";

/** Roda um script Node como "programa de IA", sem depender de nada instalado. */
const node = (
  script: string,
  extra: Partial<Parameters<typeof runCommand>[0]> = {},
) =>
  runCommand({
    command: process.execPath,
    args: ["-e", script],
    input: "",
    timeoutMs: 10_000,
    maxOutputBytes: 1_000_000,
    ...extra,
  });

describe("runCommand", () => {
  it("manda o pedido no stdin e devolve o stdout", async () => {
    const result = await node(
      "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(s.toUpperCase()))",
      { input: "olá exile" },
    );
    expect(result).toEqual({ ok: true, output: "OLÁ EXILE" });
  });

  it("não usa shell: operadores chegam como texto ao programa", async () => {
    const result = await runCommand({
      command: process.execPath,
      args: [
        "-e",
        "process.stdout.write(JSON.stringify(process.argv.slice(1)))",
        "a && echo x",
        "$HOME",
      ],
      input: "",
      timeoutMs: 10_000,
      maxOutputBytes: 1000,
    });
    expect(result).toEqual({ ok: true, output: '["a && echo x","$HOME"]' });
  });

  it("código de saída diferente de zero vira erro com o stderr", async () => {
    const result = await node("console.error('quebrou');process.exit(3)");
    expect(result).toEqual({
      ok: false,
      error: { kind: "exit-code", code: 3, stderr: "quebrou\n" },
    });
  });

  it("estoura o tempo e mata o processo", async () => {
    const started = Date.now();
    const result = await node("setTimeout(()=>{},60000)", { timeoutMs: 300 });
    expect(result).toEqual({
      ok: false,
      error: { kind: "timeout", seconds: 0 },
    });
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it("corta saída maior que o limite", async () => {
    const result = await node("process.stdout.write('x'.repeat(5000))", {
      maxOutputBytes: 100,
    });
    expect(result).toEqual({ ok: false, error: { kind: "output-too-large" } });
  });

  it("programa inexistente vira spawn-failed", async () => {
    const result = await runCommand({
      command: "programa-que-nao-existe-overgrim",
      args: [],
      input: "x",
      timeoutMs: 5000,
      maxOutputBytes: 1000,
    });
    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.kind).toBe("spawn-failed");
    }
  });

  it("programa que sai sem ler o stdin não derruba nada", async () => {
    const result = await node("process.stdout.write('ok')", {
      input: "x".repeat(2_000_000),
    });
    expect(result).toEqual({ ok: true, output: "ok" });
  });
});
