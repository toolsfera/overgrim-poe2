import { describe, expect, it } from "vitest";
import { splitModValues } from "./mod-values";

const values = (text: string) =>
  splitModValues(text)
    .filter((value) => value.value)
    .map((value) => value.text);

describe("splitModValues", () => {
  it("pega faixas com sinal e porcentagem", () => {
    expect(values("+(16-20)% à resistência a dano de frio")).toEqual([
      "+(16-20)%",
    ]);
  });

  it("pega duas faixas no mesmo mod", () => {
    expect(values("(11-16) a (17-23) de dano de espinhos físico")).toEqual([
      "(11-16)",
      "(17-23)",
    ]);
  });

  it("pega números soltos e decimais", () => {
    expect(values("4% de redução de dano físico adicional")).toEqual(["4%"]);
    expect(values("Regenera 0.5% de vida por segundo")).toEqual(["0.5%"]);
  });

  it("junta tudo de volta no texto original", () => {
    const text = "Chance de bloqueio aumentada em (15-19)%";
    expect(
      splitModValues(text)
        .map((value) => value.text)
        .join(""),
    ).toBe(text);
  });

  it("texto sem número fica inteiro", () => {
    expect(splitModValues("Não pode ser congelado")).toEqual([
      { text: "Não pode ser congelado", value: false },
    ]);
  });
});
