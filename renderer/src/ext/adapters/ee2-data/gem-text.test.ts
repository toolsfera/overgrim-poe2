import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";
import { readPublicFile } from "../../test-support/fixtures";
import { englishGemName, isKnownGem, localGemName } from "./gem-text";

const gems = (
  JSON.parse(readPublicFile("ext-data/reference/gems.json")) as {
    gems: { name: string }[];
  }
).gems;

describe("nomes de gema em português", () => {
  beforeAll(async () => {
    setupTests();
    await init("pt");
  });

  it("usa o nome do jogo, com o do guia em inglês ao lado", () => {
    expect(localGemName("Spectre")).toBe("Espectro");
    expect(localGemName("Spectre: Vaal Guard")).toBe("Espectro: Vaal Guard");
    expect(localGemName("Skeletal Warrior")).toBe("Guerreiro Descarnado");
    expect(localGemName("Compound Fracture")).toBe("Fratura Exposta");
    expect(englishGemName("Spectre")).toBe("Spectre");
    expect(isKnownGem("Spectre")).toBe(true);
  });

  it("nenhuma gema do guia fica sem tradução", () => {
    const sameInBoth = ["Tornado", "Inferno", "Ambrosia I", "Ambrosia II"];
    // O PoB escreve as duas últimas sem o acento do nome do jogo.
    const known = [
      ...sameInBoth,
      "Eclipse",
      "Oisin's Oath",
      "Morrigan's Insight",
    ];
    const missing = gems
      .map((g) => g.name)
      .filter((name) => localGemName(name) === name);
    expect(missing.filter((name) => !known.includes(name))).toEqual([]);
  });
});
