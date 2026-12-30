import { describe, expect, it } from "vitest";
import { indexEntries, searchLookup, type LookupEntry } from "./lookup";

const entry = (
  kind: LookupEntry["kind"],
  label: string,
  text: string[] = [],
  names: string[] = [label],
): LookupEntry => ({ kind, id: label, label, detail: "", names, text });

const INDEX = indexEntries([
  entry(
    "unique",
    "Sangue Mágico",
    ["Legacy of Ruby"],
    ["Sangue Mágico", "Mageblood"],
  ),
  entry("gem", "Nova Glacial", ["Área", "Frio"], ["Nova Glacial", "Ice Nova"]),
  entry("essence", "Essência da Mente", ["+mana máxima"]),
  entry("base", "Sandálias de Treliça", ["Escudo de energia"]),
  entry("base", "Escudo Simples"),
  entry("unique", "Temporalis", ["de escudo de energia máximo"]),
  entry("area", "Clearfell", ["+10% to Cold Resistance"]),
]);

const labels = (text: string) =>
  searchLookup(INDEX, text).map((entry) => entry.label);

describe("busca geral", () => {
  it("acha pelo nome no idioma do jogo ou em inglês", () => {
    expect(labels("sangue")).toEqual(["Sangue Mágico"]);
    expect(labels("mageblood")).toEqual(["Sangue Mágico"]);
    expect(labels("ice nova")).toEqual(["Nova Glacial"]);
  });

  it("põe nome antes de texto", () => {
    // Base com "escudo" no nome vem antes do único que só tem no mod,
    // mesmo com únicos antes de bases nos empates.
    expect(labels("escudo")).toEqual([
      "Escudo Simples",
      "Temporalis",
      "Sandálias de Treliça",
    ]);
    expect(labels("nova")).toEqual(["Nova Glacial"]);
    expect(labels("clear")).toEqual(["Clearfell"]);
  });

  it("acha pelo texto e ignora acento", () => {
    expect(labels("magico")).toEqual(["Sangue Mágico"]);
    expect(labels("cold resistance")).toEqual(["Clearfell"]);
  });

  it("busca vazia não traz nada", () => {
    expect(labels("  ")).toEqual([]);
  });
});
