import { describe, expect, it } from "vitest";
import { bestValues, listingTable, type ListingMod } from "./listing-columns";

const gate = (block: number, taken: number): ListingMod[] => [
  { text: `Chance de bloqueio aumentada em ${block}%`, better: 1 },
  { text: `Você sofre ${taken}% do dano de ataques bloqueados`, better: -1 },
  { text: "Inimigos são aniquilados ao bloquear" },
];

describe("listingTable", () => {
  it("põe em colunas o que muda e mostra uma vez o que é igual", () => {
    const table = listingTable([gate(95, 32), gate(86, 27)]);
    expect(table.columns.map((column) => column.label)).toEqual([
      "Chance de bloqueio aumentada em #%",
      "Você sofre #% do dano de ataques bloqueados",
    ]);
    expect(table.same).toEqual(["Inimigos são aniquilados ao bloquear"]);
    expect(table.rows[0]).toEqual({
      cells: [
        { text: "95%", value: 95 },
        { text: "32%", value: 32 },
      ],
      rest: [],
    });
  });

  it("destaca o maior ou o menor, conforme o atributo", () => {
    expect(bestValues(listingTable([gate(95, 32), gate(86, 27)]))).toEqual([
      95, 27,
    ]);
    expect(bestValues(listingTable([gate(95, 32), gate(95, 27)]))).toEqual([
      27,
    ]);
  });

  it("junta a faixa de dano numa célula", () => {
    const mod = (left: number, right: number) => [
      { text: `Adiciona ${left} a ${right} de dano físico` },
    ];
    const table = listingTable([mod(10, 20), mod(12, 24)]);
    expect(table.rows[0].cells).toEqual([{ text: "10–20", value: 15 }]);
    expect(bestValues(table)).toEqual([undefined]);
  });

  it("deixa no anúncio o mod que poucos têm", () => {
    const life = (value: number) => ({ text: `+${value} de vida máxima` });
    const table = listingTable([
      [life(10), { text: "+5 de força" }],
      [life(20)],
      [life(30)],
    ]);
    expect(table.columns).toHaveLength(1);
    expect(table.rows.map((row) => row.rest)).toEqual([
      ["+5 de força"],
      [],
      [],
    ]);
    expect(table.rows[0].cells[0]?.text).toBe("+10");
  });

  it("singular e plural ficam na mesma coluna", () => {
    const table = listingTable([
      [{ text: "Tem 1 espaço de patuá" }],
      [{ text: "Tem 2 espaços de patuá" }],
    ]);
    expect(table.columns.map((column) => column.label)).toEqual([
      "Tem # espaço de patuá",
    ]);
    expect(table.rows.map((row) => row.cells[0]?.text)).toEqual(["1", "2"]);
    expect(table.rows.every((row) => !row.rest.length)).toBe(true);
  });

  it("com um anúncio só, mantém os mods nele", () => {
    const table = listingTable([gate(95, 32)]);
    expect(table.columns).toEqual([]);
    expect(table.same).toEqual([]);
    expect(table.rows[0].rest).toHaveLength(3);
  });
});
