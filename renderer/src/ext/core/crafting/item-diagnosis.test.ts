import { describe, expect, it } from "vitest";
import type { BuildForFit } from "../build-checker/build-fit";
import type { Finding } from "../build-checker/fundamentals";
import type { CharacterSnapshot } from "../build-checker/types";
import type { Essence } from "./essences";
import {
  diagnoseItem,
  omensFor,
  type DiagnosisItem,
  type DiagnosisMod,
} from "./item-diagnosis";
import type { ModTierData, TierMod } from "./mod-tiers";
import type { Omen } from "./omens";
import { parseStatPriority } from "../build-plan/stat-priority";

const tierMod = (
  id: string,
  gen: "prefix" | "suffix",
  group: string,
  text: string,
): TierMod => ({
  id,
  gen,
  group,
  level: 1,
  stats: [],
  text,
  weightKey: ["belt"],
  weightVal: [1],
});

const findings: Finding[] = [
  {
    kind: "elemental-res-below-cap",
    area: "resistances",
    priority: 3,
    params: { element: "fire", value: 49, missing: 26, cap: 75 },
  },
];
const build: BuildForFit = {
  character: {
    level: 36,
    stats: {},
    skills: [],
  } as unknown as CharacterSnapshot,
  findings,
  gemTags: new Map(),
};

const omen = (name: string, text: string): Omen => ({
  id: name,
  name,
  dropLevel: 1,
  text: `While this item is active in your inventory ${text}`,
});
const omens: Omen[] = [
  omen(
    "Sinistral Exaltation",
    "your next Exalted Orb will add only prefix modifiers",
  ),
  omen(
    "Dextral Exaltation",
    "your next Exalted Orb will add only suffix modifiers",
  ),
  omen(
    "Greater Exaltation",
    "your next Exalted Orb will add two random modifiers",
  ),
  omen(
    "Dextral Annulment",
    "your next Orb of Annulment will remove only suffix modifiers",
  ),
  omen(
    "Sinistral Necromancy",
    "your next Desecration attempt will add only prefix modifiers",
  ),
  omen(
    "Greater Annulment",
    "your next Orb of Annulment will remove two modifiers",
  ),
  omen(
    "Light",
    "your next Orb of Annulment will remove only Desecrated modifiers",
  ),
  omen("Corruption", "your next Vaal Orb will always result in change"),
  omen(
    "Dextral Crystallisation",
    "your next Alloy, Perfect or Corrupted Essence will remove only Suffix modifiers",
  ),
];

const essence = (grade: Essence["grade"], text: string): Essence => ({
  id: `${grade}-fire`,
  name: `${grade} Essence of Ruin`,
  type: "FireResist",
  grade,
  level: 1,
  effects: [{ mod: "x", classes: ["Belt"], gen: "suffix", stats: [], text }],
});
const essences = [
  essence("greater", "+(26-30)% to Fire Resistance"),
  essence("normal", "+(21-25)% to Fire Resistance"),
  essence("perfect", "+(31-35)% to Fire Resistance"),
];
const catalog = { essences, omens };

const mod = (
  label: string,
  gen: "prefix" | "suffix",
  extra: Partial<DiagnosisMod> = {},
): DiagnosisMod => ({
  label,
  gen,
  fractured: false,
  desecrated: false,
  refs: [],
  ...extra,
});
const rare = (
  mods: DiagnosisMod[],
  extra: Partial<DiagnosisItem> = {},
): DiagnosisItem => ({
  rarity: "rare",
  corrupted: false,
  mirrored: false,
  sanctified: false,
  slot: "belt",
  mods,
  ...extra,
});
const kinds = (item: DiagnosisItem, withBuild = true) =>
  diagnoseItem(item, withBuild ? build : null, catalog).advice.map(
    (advice) => advice.kind,
  );

describe("diagnoseItem", () => {
  it("item corrompido não aceita mais nada", () => {
    expect(kinds(rare([], { corrupted: true }))).toEqual(["locked"]);
  });

  it("mágico com essência que cobre a lacuna: sugere a mais forte", () => {
    const result = diagnoseItem(
      rare([mod("+10 Life", "prefix")], { rarity: "magic" }),
      build,
      catalog,
    );
    const first = result.advice[0];
    expect(first.kind).toBe("essence");

    if (first.kind !== "essence") {
      return;
    }

    expect(first.perfect).toBe(false);
    expect(first.essences[0].essence.grade).toBe("greater");
  });

  it("raro com só sufixo livre: exaltar sem presságio de lado; profanar é a alternativa", () => {
    const item = rare([
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "prefix"),
      mod("+20% Fire Res", "suffix", { refs: ["+#% to Fire Resistance"] }),
    ]);
    const result = diagnoseItem(item, build, catalog);
    expect(result.suffixes).toEqual({ used: 1, max: 3 });
    const exalt = result.advice.find((advice) => advice.kind === "exalt");
    expect(exalt).toMatchObject({ side: "suffix", steered: false });

    // Prefixos cheios: o Exaltado já só cai em sufixo, então nada de Dextral; com
    // dois sufixos livres, o Maior (dois mods de uma vez) ainda vale.
    if (exalt?.kind === "exalt") {
      expect(exalt.omens.map((omen) => omen.name)).toEqual([
        "Greater Exaltation",
      ]);
    }

    expect(
      result.advice.find((advice) => advice.kind === "desecrate"),
    ).toMatchObject({
      instead: false,
    });
    expect(result.missing).toEqual([]);
  });

  it("um espaço só: profanar vem como alternativa ao Exaltado", () => {
    const item = rare([
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "prefix"),
      mod("d", "suffix"),
      mod("e", "suffix"),
    ]);
    const result = diagnoseItem(item, build, catalog);
    expect(
      result.advice.find((advice) => advice.kind === "desecrate"),
    ).toMatchObject({
      instead: true,
    });
  });

  it("dois lados livres: presságio puxa para o único lado com mod útil", () => {
    const tiers: ModTierData = {
      bases: { "Heavy Belt": { type: "Belt", tags: ["belt"] } },
      mods: [
        tierMod(
          "Fire1",
          "suffix",
          "FireResistance",
          "+(10-15)% to Fire Resistance",
        ),
        tierMod("Str1", "suffix", "Strength", "+(5-8) to Strength"),
        tierMod("Mana1", "prefix", "Mana", "+(10-20) to maximum Mana"),
        tierMod("Armour1", "prefix", "Armour", "+(10-20) to Armour"),
      ],
    };
    const item = rare(
      [mod("a", "prefix", { group: "Mana" }), mod("b", "suffix")],
      {
        base: "Heavy Belt",
        itemLevel: 40,
      },
    );
    const exalt = diagnoseItem(item, build, { ...catalog, tiers }).advice.find(
      (advice) => advice.kind === "exalt",
    );

    if (exalt?.kind !== "exalt") {
      throw new Error("sem exaltado");
    }

    expect(exalt.steered).toBe(true);
    expect(exalt.side).toBe("suffix");
    expect(exalt.omens.map((omen) => omen.name)).toEqual([
      "Dextral Exaltation",
    ]);
    // Mana já está no item: não volta a rolar; Armadura não ajuda.
    expect(exalt.pools).toEqual([
      { side: "prefix", total: 1, useful: [] },
      {
        side: "suffix",
        total: 2,
        useful: [
          {
            group: "FireResistance",
            text: "+(10-15)% to Fire Resistance",
            typical: "+(10-15)% to Fire Resistance",
          },
        ],
      },
    ]);
  });

  it("dois lados livres sem lado a preferir: o Maior (dois mods), sem presságio de lado", () => {
    const item = rare([mod("a", "prefix"), mod("b", "suffix")]);
    const exalt = diagnoseItem(item, build, catalog).advice.find(
      (advice) => advice.kind === "exalt",
    );

    if (exalt?.kind !== "exalt") {
      throw new Error("sem exaltado");
    }

    expect(exalt.omens.map((omen) => omen.name)).toEqual([
      "Greater Exaltation",
    ]);
  });

  it("anular com presságio de lado só quando protege um mod útil do outro lado", () => {
    const fire = { refs: ["+#% to Fire Resistance"] };
    const annul = (mods: DiagnosisMod[]) => {
      const advice = diagnoseItem(rare(mods), build, catalog).advice.find(
        (advice) => advice.kind === "annul",
      );
      return advice?.kind === "annul"
        ? advice.omens.map((omen) => omen.name)
        : [];
    };
    // Inúteis só nos sufixos, prefixos úteis: o Dextral protege os prefixos.
    expect(
      annul([
        mod("a", "prefix", fire),
        mod("b", "prefix", fire),
        mod("c", "prefix", fire),
        mod("x", "suffix"),
        mod("y", "suffix"),
        mod("z", "suffix"),
      ]),
    ).toContain("Dextral Annulment");
    // Prefixos também inúteis: qualquer anulação já tira um inútil.
    expect(
      annul([
        mod("a", "prefix"),
        mod("b", "prefix"),
        mod("c", "prefix"),
        mod("x", "suffix"),
        mod("y", "suffix"),
        mod("z", "suffix"),
      ]),
    ).not.toContain("Dextral Annulment");
  });

  it("4+ mods com um tier máximo útil e sem fratura: fraturar primeiro", () => {
    const item = rare([
      mod("Fire Res T1", "suffix", {
        refs: ["+#% to Fire Resistance"],
        rank: 1,
      }),
      mod("Fire Res T4", "suffix", { refs: ["+#% to Fire Resistance"] }),
      mod("b", "prefix"),
      mod("c", "prefix"),
    ]);
    expect(kinds(item)[0]).toBe("fracture");
  });

  it("poucos mods úteis: não fratura agora; anular, preencher, depois fraturar", () => {
    const item = rare([
      mod("Fire Res T1", "suffix", {
        refs: ["+#% to Fire Resistance"],
        rank: 1,
      }),
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "prefix"),
      mod("d", "suffix"),
      mod("e", "suffix"),
    ]);
    const result = diagnoseItem(item, build, catalog);
    expect(result.advice.map((advice) => advice.kind)).not.toContain(
      "fracture",
    );
    expect(result.advice.map((advice) => advice.kind)).toContain("annul");
    expect(result.later).toMatchObject([
      { kind: "exalt", refill: true },
      { kind: "desecrate", refill: true },
      { kind: "fracture", odds: { useful: 1, total: 6 } },
      { kind: "done" },
      { kind: "vaal" },
    ]);
  });

  it("já tem mod fraturado: não sugere fraturar de novo", () => {
    const item = rare([
      mod("Fire Res T1", "suffix", {
        refs: ["+#% to Fire Resistance"],
        rank: 1,
        fractured: true,
      }),
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "suffix"),
    ]);
    expect(kinds(item)).not.toContain("fracture");
  });

  it("6/6 com mods inúteis: essência perfeita e anular do lado deles", () => {
    const item = rare([
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "prefix"),
      mod("Fire", "suffix", { refs: ["+#% to Fire Resistance"] }),
      mod("x", "suffix"),
      mod("y", "suffix"),
    ]);
    const result = diagnoseItem(item, build, catalog);
    expect(result.advice.map((advice) => advice.kind)).toEqual(["annul"]);
  });

  it("mod de aliado que o guia pede não é anulado", () => {
    const allies = "Allies in your Presence deal #% increased Damage";
    const item = rare([
      mod("Allies dmg", "prefix", { refs: [allies] }),
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("Fire", "suffix", { refs: ["+#% to Fire Resistance"] }),
      mod("x", "suffix"),
      mod("y", "suffix"),
    ]);
    const result = diagnoseItem(
      item,
      { ...build, priorities: [parseStatPriority(5, allies)] },
      catalog,
    );
    const judged = result.mods.find((mod) => mod.label === "Allies dmg");
    expect(judged?.reasons).toEqual([
      { kind: "priority", rank: 5, text: allies },
    ]);
    const annul = result.advice.find((advice) => advice.kind === "annul");
    expect(annul?.kind === "annul" && annul.mods).not.toContain("Allies dmg");
  });

  it("6/6 e tudo útil: pronto, Vaal opcional", () => {
    const fire = { refs: ["+#% to Fire Resistance"] };
    const item = rare([
      mod("a", "prefix", fire),
      mod("b", "prefix", fire),
      mod("c", "prefix", fire),
      mod("d", "suffix", fire),
      mod("e", "suffix", fire),
      mod("f", "suffix", fire),
    ]);
    expect(kinds(item)).toEqual(["done", "vaal"]);
  });

  it("anular: Luz e Maior só quando não arriscam um mod útil", () => {
    const fire = { refs: ["+#% to Fire Resistance"] };
    const full = (extra: Partial<DiagnosisMod>) =>
      rare([
        mod("a", "prefix", fire),
        mod("b", "prefix", fire),
        mod("c", "prefix", extra),
        mod("d", "suffix", fire),
        mod("e", "suffix", fire),
        mod("x", "suffix"),
      ]);
    const annulOmens = (item: DiagnosisItem) => {
      const advice = diagnoseItem(item, build, catalog).advice.find(
        (advice) => advice.kind === "annul",
      );
      return advice?.kind === "annul"
        ? advice.omens.map((omen) => omen.name)
        : [];
    };
    // Inúteis dos dois lados, nenhum profanado: nem Luz nem Maior.
    expect(annulOmens(full({}))).toEqual([]);
    // Todo profanado é inútil: a Luz tira só ele.
    expect(annulOmens(full({ desecrated: true }))).toEqual(["Light"]);
  });

  it("qualidade e encaixe entram antes da Vaal", () => {
    const fire = { refs: ["+#% to Fire Resistance"] };
    const item = rare(
      ["a", "b", "c"]
        .map((id) => mod(id, "prefix", fire))
        .concat(["d", "e", "f"].map((id) => mod(id, "suffix", fire))),
      {
        quality: 8,
        qualityClass: "armour",
        sockets: { current: 1, max: 2 },
      },
    );
    expect(kinds(item)).toEqual(["quality", "socket", "done", "vaal"]);
    // Já no máximo: nada a fazer.
    const maxed = {
      ...item,
      quality: 20,
      sockets: { current: 2, max: 2 },
    };
    expect(kinds(maxed)).toEqual(["done", "vaal"]);
    // Único: só qualidade e encaixe.
    expect(kinds({ ...item, rarity: "unique" })).toEqual([
      "quality",
      "socket",
      "unique",
    ]);
  });

  it("mostra o resto do caminho depois dos passos de agora", () => {
    const later = (item: DiagnosisItem) =>
      diagnoseItem(item, build, catalog).later.map((advice) => advice.kind);
    const magic = rare([mod("a", "prefix")], { rarity: "magic" });
    expect(later(magic)).toEqual([
      "fracture",
      "exalt",
      "desecrate",
      "annul",
      "done",
      "vaal",
    ]);
    // Raro com sufixo livre: exaltar e profanar agora; depois anular, pronto, Vaal.
    const open = rare([
      mod("a", "prefix"),
      mod("b", "prefix"),
      mod("c", "prefix"),
      mod("Fire", "suffix", { refs: ["+#% to Fire Resistance"] }),
    ]);
    expect(later(open)).toEqual(["annul", "done", "vaal"]);
    // Corrompido: não há caminho.
    expect(later({ ...open, corrupted: true })).toEqual([]);
  });

  it("sem build: conta slots e sugere exaltar, sem julgar mods", () => {
    const result = diagnoseItem(rare([mod("a", "prefix")]), null, catalog);
    expect(result.prefixes).toEqual({ used: 1, max: 3 });
    expect(result.advice[0]).toMatchObject({ kind: "exalt", side: "any" });
  });
});

describe("omensFor", () => {
  it("separa adicionar de remover e filtra pelo lado", () => {
    expect(
      omensFor(omens, "annulment", "suffix", "remove").map((omen) => omen.name),
    ).toEqual(["Dextral Annulment"]);
    expect(
      omensFor(omens, "exalted", "any", "add").map((omen) => omen.name),
    ).toEqual(["Greater Exaltation"]);
  });
});
