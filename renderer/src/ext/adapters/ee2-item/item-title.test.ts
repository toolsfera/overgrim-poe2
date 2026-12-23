import { describe, expect, it } from "vitest";
import type { ParsedItem } from "@/parser";
import { itemTitle } from "./item-title";

const item = (rawText: string) =>
  ({ rawText, info: { name: "Base" } }) as unknown as ParsedItem;

describe("itemTitle", () => {
  it("raro: nome e base", () => {
    expect(
      itemTitle(
        item(
          "Classe do Item: Cetros\r\nRaridade: Raro\r\nTecedeira Dor\r\nCetro Barulhento\r\n--------\r\nEspírito: 100",
        ),
      ),
    ).toEqual({ name: "Tecedeira Dor", base: "Cetro Barulhento" });
  });

  it("mágico: uma linha só", () => {
    expect(
      itemTitle(
        item(
          "Item Class: Rings\nRarity: Magic\nSapphire Ring of the Fox\n--------\nx",
        ),
      ),
    ).toEqual({ name: "Sapphire Ring of the Fox" });
  });
});
