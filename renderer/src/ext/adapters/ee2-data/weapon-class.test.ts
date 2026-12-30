import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import {
  filterClassOfBase,
  filterClassOfCategory,
  localizedBaseName,
  artOfClass,
  sampleBaseOfClass,
  weaponClassesOfBuild,
} from "./weapon-class";

describe("filterClassOfBase", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("mapeia bases reais para o Class do filtro", () => {
    expect(filterClassOfBase("Ironwood Shortbow")).toBe("Bows");
    expect(filterClassOfBase("Orb of Alchemy")).toBe("Stackable Currency");
  });

  it("separa escudos e frascos pelo nome e põe runas em Augment", () => {
    expect(filterClassOfBase("Splintered Tower Shield")).toBe("Tower Shields");
    expect(filterClassOfBase("Lesser Life Flask")).toBe("Life Flasks");
    expect(filterClassOfBase("Lesser Mana Flask")).toBe("Mana Flasks");
    expect(filterClassOfBase("Adept Rune")).toBe("Augment");
  });

  it("devolve undefined para base desconhecida", () => {
    expect(filterClassOfBase("Base Que Nao Existe")).toBeUndefined();
  });

  it("mapeia categorias especiais", () => {
    expect(filterClassOfCategory("Warstaff")).toBe("Quarterstaves");
    expect(filterClassOfCategory("Focus")).toBe("Foci");
    expect(filterClassOfCategory("Quiver")).toBe("Quivers");
    expect(filterClassOfCategory("Wand")).toBe("Wands");
  });

  it("junta só slots de arma, sem repetir e ordenado", () => {
    expect(
      weaponClassesOfBuild([
        { slot: "weapon1", baseType: "Ironwood Shortbow" },
        { slot: "weapon2", baseType: "Ironwood Shortbow" },
        { slot: "ring1", baseType: "Amethyst Ring" },
        { slot: "weapon2" },
      ]),
    ).toEqual(["Bows"]);
    expect(
      weaponClassesOfBuild([
        { slot: "weapon2", baseType: "Ironwood Shortbow" },
        { slot: "weapon1", baseType: "Orb of Alchemy" },
      ]),
    ).toEqual(["Bows", "Stackable Currency"]);
  });
});

describe("artOfClass", () => {
  it("toda classe de equipamento do jogo tem arte, escudos também", () => {
    for (const cls of ["Crest Shields", "Tower Shields", "Bows", "Rings"]) {
      expect(artOfClass(cls), cls).toMatch(/^https:/);
    }

    expect(artOfClass("Instance Local Items")).toBeUndefined();
  });
});

describe("sampleBaseOfClass", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("acha uma base real da Class do filtro", () => {
    for (const cls of ["Coin", "Bows", "Body Armours"]) {
      const base = sampleBaseOfClass(cls);
      expect(base, cls).toBeTruthy();
      expect(filterClassOfBase(base!)).toBe(cls);
    }

    // Alguns itens de missão dividem o nome com fragmentos; basta ser um item real.
    expect(sampleBaseOfClass("Quest Items")).toBeTruthy();
  });

  it("devolve undefined para Class sem item no catálogo", () => {
    expect(sampleBaseOfClass("Instance Local Items")).toBeUndefined();
    expect(sampleBaseOfClass("Fishing Rods")).toBeUndefined();
  });

  it("nome no idioma carregado, ou o próprio nome se não achar", () => {
    expect(localizedBaseName("Ironwood Shortbow")).toBe("Ironwood Shortbow");
    expect(localizedBaseName("Nada Disso")).toBe("Nada Disso");
  });
});
