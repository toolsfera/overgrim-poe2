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
  const NEWS = {
    title: { pt: "Baú novo", en: "New stash" },
    changes: [
      { type: "added", pt: "Ganhou isto", en: "Got this" },
      { type: "fixed", pt: "Corrigiu aquilo", en: "Fixed that" },
    ],
  };

  it("trazem tudo em português e depois em inglês, em lista", () => {
    const notes = releaseNotes(NEWS, "0.2.0");
    const [, pt, en] = notes.split(/^## /m);
    expect(pt).toMatch(/flag-pt\.png.* Português/);
    expect(pt).toContain("- Ganhou isto\n- Corrigiu aquilo");
    expect(pt).toContain("- `Overgrim-PoE2-Setup-0.2.0.exe`: instala");
    expect(en).toMatch(/flag-en\.png.* English/);
    expect(en).toContain("- Got this\n- Fixed that");
    expect(en).toContain("- `Overgrim-PoE2-Portable-0.2.0.exe`: runs");
    expect(notes).not.toContain("SHA-256");
  });

  it("trazem o hash, e o link da análise só quando ela vai existir", () => {
    const hashes = `${HASH} *Overgrim-PoE2-Setup-0.2.0.exe\n`;
    const notes = releaseNotes(NEWS, "0.2.0", hashes);
    expect(notes).toContain(`- \`Overgrim-PoE2-Setup-0.2.0.exe\`: \`${HASH}\``);
    expect(notes).not.toContain("virustotal.com");
    expect(releaseNotes(NEWS, "0.2.0", hashes, true)).toContain(
      `[VirusTotal](https://www.virustotal.com/gui/file/${HASH})`,
    );
  });

  it("recusam versão contada num idioma só", () => {
    const changes = [{ type: "added", pt: "Só em português", en: "" }];
    expect(() => releaseNotes({ ...NEWS, changes }, "0.2.0")).toThrow(
      "pt e en",
    );
  });
});
