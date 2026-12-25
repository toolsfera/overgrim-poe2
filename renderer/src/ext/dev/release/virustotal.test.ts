import { describe, expect, it, vi } from "vitest";
import {
  alertOf,
  annotate,
  linkOf,
  pacedClient,
  verdictOf,
} from "./virustotal.mjs";

const HASH = "a".repeat(64);
const clean = { category: "undetected", result: null };
const verdict = verdictOf("Setup.exe", HASH, {
  Alfa: clean,
  Beta: { category: "malicious", result: "Gen:Variant" },
  Gama: { category: "type-unsupported", result: null },
  Delta: { category: "timeout", result: null },
});

describe("resultado do VirusTotal", () => {
  it("conta só quem deu opinião", () => {
    expect(verdict).toMatchObject({
      total: 2,
      flagged: ["Beta (Gen:Variant)"],
    });
    expect(() => verdictOf("x.exe", HASH, {})).toThrow("vazia");
  });
  it("as notas ganham o número, e rodar de novo troca o anterior", () => {
    const notes = `- \`Setup.exe\` ([VirusTotal](${linkOf(HASH)}))`;
    const first = annotate(notes, [verdict]);
    expect(first).toContain(`[VirusTotal: 1/2](${linkOf(HASH)})`);
    const again = annotate(first, [{ ...verdict, flagged: [], total: 70 }]);
    expect(again).toContain("[VirusTotal: 0/70]");
    expect(again).not.toContain("1/2");
  });
  it("só avisa quando alguém acusa", () => {
    expect(alertOf([{ ...verdict, flagged: [] }])).toBe("");
    expect(alertOf([verdict])).toContain("- Beta (Gen:Variant)");
  });
});

describe("pedidos", () => {
  it("leva a chave no cabeçalho, espera entre um e outro e não esconde erro", async () => {
    const ask = vi.fn(async () => Response.json({ data: 1 }));
    const request = pacedClient("k", ask as unknown as typeof fetch, 40);
    const start = Date.now();
    await request("https://x/1");
    await request("https://x/2");
    expect(Date.now() - start).toBeGreaterThanOrEqual(35);
    expect(ask).toHaveBeenCalledWith("https://x/1", {
      headers: { "x-apikey": "k" },
    });
    const refused = async () => new Response("", { status: 429 });
    await expect(
      pacedClient("k", refused as unknown as typeof fetch, 0)("https://x"),
    ).rejects.toThrow("429");
  });
});
