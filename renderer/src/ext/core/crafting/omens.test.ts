import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  omenEffect,
  omenEffectEn,
  omenEffectParts,
  omenGroup,
  omenSections,
  parseOmenTranslations,
  parseOmens,
  type Omen,
  omenAim,
} from "./omens";

const read = (file: string) =>
  readFileSync(
    new URL(`../../../../public/ext-data/crafting/${file}`, import.meta.url),
    "utf8",
  );
const omens = parseOmens(read("omens.json"))._unsafeUnwrap();
const translations = parseOmenTranslations(
  read("omens.pt.json"),
)._unsafeUnwrap();
const byName = (name: string) => omens.find((omen) => omen.name === name)!;

describe("presságios com os dados do RePoE", () => {
  it("marca o que diferencia presságios da mesma moeda, sem mudar o texto", () => {
    const keys = (name: string, locale: string) =>
      omenEffectParts(omenEffect(byName(name), translations, locale).text)
        .filter((part) => part.key)
        .map((part) => part.text);
    expect(keys("Omen of Dextral Exaltation", "pt")).toEqual(["só sufixos"]);
    expect(keys("Omen of Sinistral Erasure", "en")).toEqual([
      "only prefix modifiers",
    ]);
    expect(keys("Omen of Whittling", "pt")).toEqual([
      "modificador de menor nível",
    ]);
    expect(keys("Omen of Answered Prayers", "pt")).toEqual([]);

    for (const omen of omens) {
      const { text } = omenEffect(omen, translations, "pt");
      const parts = omenEffectParts(text);
      expect(parts.map((part) => part.text).join("")).toBe(text);
    }
  });

  it("agrupa pela moeda que o presságio muda", () => {
    expect(omenGroup(byName("Omen of Whittling"))).toBe("chaos");
    expect(omenGroup(byName("Omen of Sinistral Exaltation"))).toBe("exalted");
    expect(omenGroup(byName("Omen of Chaotic Rarity"))).toBe("waystone");
    expect(omenGroup(byName("Omen of Light"))).toBe("annulment");
    expect(omenGroup(byName("Omen of Putrefaction"))).toBe("desecration");
    expect(omenGroup(byName("Medved's Saga"))).toBe("logbook");
    expect(omenGroup(byName("Omen of Resurgence"))).toBe("other");
  });

  it("todo presságio cai em uma seção, na ordem da tela", () => {
    const sections = omenSections(omens);
    expect(sections[0].group.id).toBe("exalted");
    expect(sections.flatMap((section) => section.omens)).toHaveLength(
      omens.length,
    );
  });

  // Quebra depois de um patch que muda textos: rode o gerador, ele lista o que revisar.
  it("toda descrição tem tradução para o texto atual", () => {
    const stale = omens
      .filter((omen) => omen.text && translations[omen.id]?.en !== omen.text)
      .map((omen) => omen.name);
    expect(stale).toEqual([]);
  });
});

describe("omenEffect", () => {
  const omen: Omen = {
    id: "X",
    name: "Omen of X",
    dropLevel: 1,
    text: "While this item is active in your inventory your next Chaos Orb will remove only prefix modifiers",
  };

  it("tira o começo que vale para todos e fecha a frase", () => {
    expect(omenEffectEn(omen.text)).toBe(
      "Your next Chaos Orb will remove only prefix modifiers.",
    );
    expect(omenEffectEn("")).toBe("");
  });

  it("usa a tradução só se ela for do texto atual", () => {
    const pt = { X: { en: omen.text, pt: "O próximo Orbe do Caos…" } };
    expect(omenEffect(omen, pt, "pt")).toEqual({
      text: "O próximo Orbe do Caos…",
      translated: true,
    });
    const old = { X: { en: "texto antigo", pt: "tradução antiga" } };
    expect(omenEffect(omen, old, "pt")).toEqual({
      text: "Your next Chaos Orb will remove only prefix modifiers.",
      translated: false,
    });
    expect(omenEffect(omen, pt, "en").translated).toBe(true);
  });
});

describe("omenAim", () => {
  it("lê do texto o lado e se põe ou tira", () => {
    const aim = (text: string) => omenAim({ text });
    expect(aim("your next Exalted Orb will add only suffix modifiers")).toBe(
      "suffix",
    );
    expect(aim("your next Chaos Orb will remove only prefix modifiers")).toBe(
      "remove_prefix",
    );
    expect(
      aim("your next Chaos Orb will remove the lowest level modifier"),
    ).toBe("remove");
    expect(aim("result in the maximum number of prefix modifiers")).toBe(
      "most_prefix",
    );
    expect(aim("add two random modifiers")).toBeUndefined();
  });
});
