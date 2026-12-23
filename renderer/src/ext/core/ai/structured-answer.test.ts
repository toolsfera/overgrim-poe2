import { describe, expect, it } from "vitest";
import { parseStructuredAnswer } from "./structured-answer";

const json = JSON.stringify({
  summary: "Falta resistência a fogo.",
  cards: [
    {
      kind: "step",
      title: "Exalte",
      detail: "Use um Orbe Exaltado.",
      item: "Exalted Orb",
    },
    { kind: "nonsense", title: "Dica", detail: "Confira o tier." },
    { kind: "risk", title: "", detail: "" },
  ],
});

describe("parseStructuredAnswer", () => {
  it("lê o JSON puro", () => {
    const answer = parseStructuredAnswer(json);
    expect(answer.summary).toBe("Falta resistência a fogo.");
    expect(answer.cards).toEqual([
      {
        kind: "step",
        title: "Exalte",
        detail: "Use um Orbe Exaltado.",
        item: "Exalted Orb",
      },
      { kind: "tip", title: "Dica", detail: "Confira o tier." },
    ]);
  });

  it("aceita cerca de código e texto em volta (Claude, Gemini, Codex)", () => {
    const answer = parseStructuredAnswer(
      `Claro! Aqui está:\n\`\`\`json\n${json}\n\`\`\`\nBom jogo.`,
    );
    expect(answer.cards).toHaveLength(2);
  });

  it("pula chaves que não são JSON antes do objeto", () => {
    const answer = parseStructuredAnswer(`Use {chave} assim. ${json}`);
    expect(answer.summary).toBe("Falta resistência a fogo.");
  });

  it("sem JSON, devolve o texto limpo como resumo", () => {
    expect(parseStructuredAnswer("**Use** um Orbe Exaltado.")).toEqual({
      summary: "Use um Orbe Exaltado.",
      cards: [],
    });
  });
});
