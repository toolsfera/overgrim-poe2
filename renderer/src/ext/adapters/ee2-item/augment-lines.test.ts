import { describe, expect, it, vi } from "vitest";
import { cleanEffect } from "../ee2-data/clean-text";
import { augmentLines } from "./augment-lines";

vi.mock("../ee2-data/trade-stat-ref", () => ({
  tradeStatRef: (id?: string) => id && `ref:${id}`,
}));

const stats = (ids: string[]) =>
  ids.map((id) => ({
    string: "",
    values: [],
    categories: [],
    tradeId: [id],
    socketBound: false,
  }));

describe("augmentLines", () => {
  it("limpa o sinal duplo e o espaço invisível do texto do jogo", () => {
    expect(cleanEffect("\u3164+-15% de vida máxima")).toBe(
      "-15% de vida máxima",
    );
    expect(cleanEffect("+20 de vida máxima")).toBe("+20 de vida máxima");
  });

  it("separa perda e ganho, cada um com a sua referência", () => {
    expect(
      augmentLines({
        displayString: "\u3164+-15% de vida\nGanha 15%",
        stats: stats(["a", "b"]),
      }),
    ).toEqual([
      { text: "-15% de vida", refs: ["ref:a"] },
      { text: "Ganha 15%", refs: ["ref:b"] },
    ]);
  });
});
