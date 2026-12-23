import { describe, expect, it } from "vitest";
import {
  addSavedSearch,
  matchesSearch,
  normalizeSearchText,
  removeSavedSearch,
  searchHaystack,
  searchTerms,
} from "./guide-search";

describe("busca dos guias", () => {
  it("ignora acento, caixa e espaços extras", () => {
    expect(normalizeSearchText("  Orbe   da ANULAÇÃO ")).toBe(
      "orbe da anulacao",
    );
    expect(normalizeSearchText("+(30-39) de Vida")).toBe("30 39 de vida");
    expect(searchTerms("  ")).toEqual([]);
    expect(searchTerms("Caos  Exaltado")).toEqual(["caos", "exaltado"]);
  });

  it("exige todas as palavras, em qualquer ordem e em qualquer parte", () => {
    const hay = searchHaystack([
      "Presságio da Dextralidade",
      "O próximo Orbe do Caos remove só sufixos.",
    ]);
    expect(matchesSearch(hay, searchTerms("caos sufix"))).toBe(true);
    expect(matchesSearch(hay, searchTerms("presságio orbe"))).toBe(true);
    expect(matchesSearch(hay, searchTerms("caos prefixo"))).toBe(false);
    expect(matchesSearch(hay, [])).toBe(true);
  });

  it("casa com o começo das palavras, não com o meio", () => {
    const hay = searchHaystack(["Chance de ganhar Agressividade ao matar"]);
    expect(matchesSearch(hay, searchTerms("vida"))).toBe(false);
    expect(matchesSearch(hay, searchTerms("agress"))).toBe(true);
    expect(matchesSearch(hay, searchTerms("+(30"))).toBe(false);
    const life = searchHaystack(["+(30-39) de vida máxima"]);
    expect(matchesSearch(life, searchTerms("vida max"))).toBe(true);
    expect(matchesSearch(life, searchTerms("30"))).toBe(true);
  });

  it("buscas salvas: sem vazias, sem repetidas, até 20", () => {
    expect(addSavedSearch([], "  vida ")).toEqual(["vida"]);
    expect(addSavedSearch(["vida"], "vida")).toEqual(["vida"]);
    expect(addSavedSearch(["vida"], "   ")).toEqual(["vida"]);
    const full = Array.from({ length: 20 }, (_, i) => `b${i}`);
    expect(addSavedSearch(full, "nova")).toBe(full);
    expect(removeSavedSearch(["a", "b"], "a")).toEqual(["b"]);
  });
});
