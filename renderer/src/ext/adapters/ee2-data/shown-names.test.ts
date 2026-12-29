import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { init, ITEM_BY_REF, ITEM_BY_TRANSLATED } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";
import { parseClipboard } from "@/parser";
import { localItemName } from "./crafting-text";
import { localGemName } from "./gem-text";
import { setEnglishNames, siteName } from "./shown-names";

/** O item copiado: o texto em português e o nome em inglês. */
const copied = (rarity: string, ...names: string[]) =>
  [
    "Classe do Item: Armaduras",
    `Raridade: ${rarity}`,
    ...names,
    "--------",
    "Nível do Item: 70",
  ].join("\n");
const none = { items: false, skills: false };

describe("jogo em português com nomes em inglês", () => {
  beforeAll(async () => {
    setupTests();
    await init("pt");
  });
  afterAll(() => setEnglishNames(none));

  it("sem as opções, tudo em português", () => {
    setEnglishNames(none);
    expect(localItemName("Orb of Annulment")).toBe("Orbe da Anulação");
    expect(localGemName("Spectre")).toBe("Espectro");
  });

  it("só itens: a moeda muda, a habilidade não", () => {
    setEnglishNames({ items: true, skills: false });
    expect(localItemName("Orb of Annulment")).toBe("Orb of Annulment");
    expect(ITEM_BY_REF("UNIQUE", "Doomgate")?.[0].name).toBe("Doomgate");
    expect(localGemName("Spectre")).toBe("Espectro");
  });

  it("só habilidades: a gema muda, o item não", () => {
    setEnglishNames({ items: false, skills: true });
    expect(localGemName("Spectre")).toBe("Spectre");
    expect(localGemName("Skeletal Warrior")).toBe("Skeletal Warrior");
    expect(localItemName("Orb of Annulment")).toBe("Orbe da Anulação");
  });

  it("acha o item pelos dois nomes e guarda o do site do trade", () => {
    setEnglishNames({ items: true, skills: true });

    for (const name of ["Orb of Annulment", "Orbe da Anulação"]) {
      const [item] = ITEM_BY_TRANSLATED("ITEM", name) ?? [];
      expect(item?.name).toBe("Orb of Annulment");
      expect(siteName(item)).toBe("Orbe da Anulação");
    }
  });

  it.each([
    ["Normal", ["Superior Vile Robe"]],
    ["Mágico", ["Hale Vile Robe of the Ox"]],
    ["Raro", ["Grim Shroud", "Vile Robe"]],
  ])("lê o item %s copiado com o nome em inglês", (rarity, names) => {
    setEnglishNames({ items: true, skills: false });
    const item = parseClipboard(copied(rarity, ...names));
    expect(item.isOk() && item.value.info.refName).toBe("Vile Robe");
    expect(item.isOk() && item.value.info.name).toBe("Vile Robe");
  });
});
