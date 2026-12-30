import { describe, expect, it } from "vitest";
import { buildFromTerms } from "./builder";
import { splitSearchTerms, testSearch } from "./tester";

const ITEM = `Classe do Item: Botas
Raridade: Raro
Passo Sombrio
Botas de Couro
--------
+62 de vida máxima
Velocidade de movimento aumentada em 25%
+31% à resistência a dano de fogo`;

describe("teste da busca contra um item", () => {
  it("divide termos com e sem aspas", () => {
    expect(
      splitSearchTerms('botas "a b" "!c|d" "sem fim').map((t) => t.body),
    ).toEqual(["botas", "a b", "!c|d", "sem fim"]);
  });

  it("todos precisam casar; ! inverte; sem caixa", () => {
    const search = buildFromTerms([
      { role: "all", fragment: "([7-9]\\d|6\\d|\\d\\d\\d).*vida" },
      {
        role: "all",
        fragment: "movimento aumentada.*([3-9]\\d|2[5-9]|\\d\\d\\d)%",
      },
      { role: "none", fragment: "frio|elétrico" },
    ]);
    const result = testSearch(search, ITEM);
    expect(result.ok).toBe(true);
    expect(result.terms.map((t) => t.match)).toEqual([
      "62 de vida",
      "movimento aumentada em 25%",
      undefined,
    ]);
    expect(testSearch('"BOTAS" "!fogo"', ITEM).terms.map((t) => t.ok)).toEqual([
      true,
      false,
    ]);
  });

  it("regex inválida não casa e busca vazia não passa", () => {
    expect(testSearch('"(a"', ITEM).terms[0].error).toBe("invalid-regex");
    expect(testSearch("  ", ITEM).ok).toBe(false);
  });
});
