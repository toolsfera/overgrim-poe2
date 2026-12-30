import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";
import { findPriceable, mainCurrencies } from "./price-pins";

describe("busca do Preço rápido", () => {
  beforeAll(async () => {
    setupTests();
    await init("pt");
  });

  it("acha pelo nome do jogo e pelo nome em inglês", () => {
    expect(findPriceable("orbe exaltado")[0].refName).toBe("Exalted Orb");
    expect(findPriceable("exalted")[0].name).toBe("Orbe Exaltado");
    expect(findPriceable("  ")).toEqual([]);
  });

  it("tem todas as moedas principais nos dados", () => {
    expect(mainCurrencies()).toHaveLength(6);
  });
});
