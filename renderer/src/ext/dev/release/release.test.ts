import { describe, expect, it } from "vitest";
import {
  closeOpenSection,
  openEnds,
  releaseNotes,
  sectionOf,
} from "./release.mjs";

const CHANGELOG = `# Changelog

## Unreleased

Resumo da nova.

### Preço
- Mudou isto.

## 0.1.0

A primeira.
`;
const HASH = "a".repeat(64);

describe("fechar uma versão", () => {
  it("dá o nome ao que estava em aberto e deixa uma seção vazia em cima", () => {
    const next = closeOpenSection(CHANGELOG, "0.2.0");
    expect(sectionOf(next, "Unreleased")).toBe("");
    expect(sectionOf(next, "0.2.0")).toContain("Mudou isto.");
    expect(sectionOf(next, "0.1.0")).toBe("A primeira.");
  });

  it("recusa versão repetida ou sem nada escrito", () => {
    expect(() => closeOpenSection(CHANGELOG, "0.1.0")).toThrow("já tem");
    const empty = closeOpenSection(CHANGELOG, "0.2.0");
    expect(() => closeOpenSection(empty, "0.3.0")).toThrow("Nada em");
  });
});

describe("versão do projeto", () => {
  // Falhou aqui? A versão foi mudada à mão. O caminho está em docs/dev/FLUXO.md.
  it("está fechada em todos os lugares", () => {
    expect(openEnds()).toEqual([]);
  });
});

describe("notas da release", () => {
  it("trazem só a versão pedida, qual arquivo baixar e o hash", () => {
    const notes = releaseNotes(
      closeOpenSection(CHANGELOG, "0.2.0"),
      "0.2.0",
      `${HASH} *Overgrim-PoE2-Setup-0.2.0.exe\n`,
    );
    expect(notes).toMatch(/^Resumo da nova\.\n\n### Preço/);
    expect(notes).not.toContain("A primeira.");
    expect(notes).toContain("Overgrim-PoE2-Portable-0.2.0.exe");
    expect(notes).toContain(`\`Overgrim-PoE2-Setup-0.2.0.exe\`: \`${HASH}\``);
    expect(notes).not.toContain("virustotal.com");
  });

  it("lista comprida fica recolhida embaixo do resumo", () => {
    const list = Array.from({ length: 60 }, (_, i) => `- Item ${i}`).join("\n");
    const notes = releaseNotes(
      `## 0.2.0\n\nResumo.\n\n### Tudo\n${list}\n`,
      "0.2.0",
      `${HASH} *a.exe`,
      true,
    );
    expect(notes).toMatch(/^Resumo\.\n\n<details>/);
    expect(notes).toContain(`virustotal.com/gui/file/${HASH}`);
  });

  it("sem a versão fechada, um rascunho de teste usa o que está em aberto", () => {
    expect(releaseNotes(CHANGELOG, "0.2.0")).toContain("Mudou isto.");
  });
});
