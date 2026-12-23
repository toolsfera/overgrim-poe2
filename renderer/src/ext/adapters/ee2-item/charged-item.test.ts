import { beforeAll, describe, expect, it } from "vitest";
import { CharmQuality } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { chargedItemOf, compareChargedItems } from "./charged-item";

describe("charged items", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("keeps a copied charm's trigger and effect and uses full charges for comparison", () => {
    const copy = (text: string) =>
      chargedItemOf(parseClipboard(text)._unsafeUnwrap())!;
    const equipped = copy(CharmQuality.rawText);
    expect(equipped.key).toBe("charm:Silver Charm");
    expect(equipped.properties).toContain("Your speed is unaffected by Slows");
    expect(
      equipped.mods.some(({ label }) => label.includes("affected by a Slow")),
    ).toBe(true);
    expect(equipped.metrics).toMatchObject({
      duration: 3.4,
      cost: 20,
      capacity: 60,
      uses: 3,
      lifeOnUse: 106,
    });
    expect(equipped.openAffixes).toBe(0);

    const candidate = copy(
      CharmQuality.rawText
        .replace("3.40 (augmented)", "4.00 (augmented)")
        .replace("Currently has 0 Charges", "Currently has 12 Charges"),
    );
    expect(candidate.metrics.uses).toBe(3);
    expect(compareChargedItems(equipped, candidate).verdict).toBe("better");
    expect(
      compareChargedItems(equipped, { ...candidate, key: "charm:Ruby Charm" })
        .verdict,
    ).toBe("different_effect");
  });

  it("reports trade-offs when a flask recovers more per use but takes longer", () => {
    const copy = (recovery: number, duration: number) =>
      chargedItemOf(
        parseClipboard(`Item Class: Life Flasks
Rarity: Normal
Transcendent Life Flask
--------
Recovers ${recovery} Life over ${duration} Seconds
Consumes 10 of 75 Charges on use
Currently has 0 Charges
--------
Item Level: 50
`)._unsafeUnwrap(),
      )!;
    const equipped = copy(840, 4);
    const candidate = copy(900, 5);
    expect(equipped.key).toBe("flask:life");
    expect(equipped.openAffixes).toBe(2);
    expect(compareChargedItems(equipped, candidate).verdict).toBe("mixed");
  });

  it("reads localized flask properties from the Portuguese clipboard format", async () => {
    await init("pt");
    const item = parseClipboard(`Classe do Item: Frascos de Vida
Raridade: Normal
Frasco de Vida Transcendental
--------
Recupera 840 de Vida em 3,50 (aumentado) Segundo
Consome 10 de 75 Cargas ao usar
0 Carga(s) no Momento
--------
Nível do Item: 50
`)._unsafeUnwrap();

    const review = chargedItemOf(item)!;
    expect(review.key).toBe("flask:life");
    expect(review.metrics).toMatchObject({
      recovery: 840,
      duration: 3.5,
      cost: 10,
      capacity: 75,
      uses: 7,
    });
  });
});
