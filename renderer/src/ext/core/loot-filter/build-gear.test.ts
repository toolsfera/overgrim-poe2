import { readPublicFile } from "../../test-support/fixtures";
import {
  applyBuildGear,
  bestRareBases,
  bestRaresCut,
  buildWeaponClasses,
  fitsDefences,
  mainDefences,
} from "./build-gear";
import { applyPersonalHighlights } from "./personal-highlights";
import { parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import { simulateItem } from "./simulate";
import { applyStrictness } from "./strictness";
import type { BuildFilter, FilterDocument, FilterItem } from "./types";

const full = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));
/** O simulador não lê `UnidentifiedItemTier`; aqui só interessa a queda comum. */
const source: FilterDocument = {
  ...full,
  items: full.items.filter(
    (i) =>
      i.kind !== "block" ||
      !i.lines.some(
        (line) => !line.commented && line.keyword === "UnidentifiedItemTier",
      ),
  ),
};
const LEVELS = [0, 1, 2, 3, 4, 5, 6] as const;
const build: BuildFilter = {
  weaponClasses: ["Bows", "Quivers"],
  defences: ["evasion"],
  showRares: "best",
  hideUnused: true,
};
const gear = (
  baseType: string,
  itemClass: string,
  extra: Partial<FilterItem> = {},
): FilterItem => ({
  baseType,
  itemClass,
  rarity: "Rare",
  areaLevel: 80,
  itemLevel: 80,
  identified: false,
  corrupted: false,
  mirrored: false,
  ...extra,
});
const bow = gear("Guardian Bow", "Bows");
const weakBow = gear("Warden Bow", "Bows");
const wand = gear("Withered Wand", "Wands");
const vest = gear("Slipstrike Vest", "Body Armours", {
  baseDefences: { evasion: 519 },
});
const robe = gear("Vile Robe", "Body Armours", {
  baseDefences: { energyShield: 200 },
});
const hybrid = gear("Sleek Jacket", "Body Armours", {
  baseDefences: { evasion: 250, energyShield: 90 },
});
const action = (doc: FilterDocument, item: FilterItem) =>
  simulateItem(doc, item).action;

it("mostra os raros bons da build em todo rigor, sem som", () => {
  for (const level of LEVELS) {
    const doc = applyBuildGear(applyStrictness(source, level), source, build);
    expect(action(doc, bow)).toBe("Show");
    expect(action(doc, vest)).toBe("Show");
    expect(action(doc, gear("Sapphire Ring", "Rings"))).toBe("Show");
  }

  const max = applyStrictness(source, 6);
  expect(action(max, bow)).toBe("Hide");
  const shown = simulateItem(applyBuildGear(max, source, build), bow);
  expect(shown.decidedBy?.key).toBe("ec-build|show|0");
  expect(shown.visuals.sound).toBeUndefined();
});

it("base fraca só aparece com todas as bases", () => {
  const max = applyStrictness(source, 6);
  expect(action(applyBuildGear(max, source, build), weakBow)).toBe("Hide");
  const all = applyBuildGear(max, source, { ...build, showRares: "all" });
  expect(action(all, weakBow)).toBe("Show");
  expect(action(all, wand)).toBe("Hide");
  expect(action(all, robe)).toBe("Hide");
});

it("esconde o equipamento comum que a build não usa em todo rigor", () => {
  for (const level of LEVELS) {
    const plain = applyStrictness(source, level);
    const doc = applyBuildGear(plain, source, build);

    for (const item of [wand, robe, hybrid]) {
      expect(action(doc, item)).toBe("Hide");
      expect(action(doc, { ...item, rarity: "Magic" })).toBe("Hide");
    }

    // Qualidade, encaixe e tudo que não é equipamento comum seguem iguais.
    for (const item of [
      { ...wand, quality: 12 },
      { ...robe, sockets: 1 },
      { ...wand, rarity: "Unique" as const },
      gear("Divine Orb", "Stackable Currency", { rarity: "Normal" }),
      gear("Heavy Belt", "Belts", { rarity: "Magic" }),
    ]) {
      expect(action(doc, item)).toBe(action(plain, item));
    }
  }
});

it("não passa na frente dos destaques nem do tier forçado a aparecer", () => {
  const plain = applyStrictness(source, 2);
  const highlighted = applyPersonalHighlights(plain, {
    enabled: true,
    entries: [
      {
        baseType: wand.baseType,
        itemClass: wand.itemClass,
        minItemLevel: 1,
        purpose: "craft",
      },
    ],
  });
  const normal: FilterItem = { ...wand, rarity: "Normal" };
  expect(action(applyBuildGear(plain, source, build), normal)).toBe("Hide");
  expect(action(applyBuildGear(highlighted, source, build), normal)).toBe(
    "Show",
  );
  const key = simulateItem(plain, wand).decidedBy!.key;
  const forced = applyBuildGear(plain, source, build, {
    [key]: { visible: true },
  });
  expect(action(forced, wand)).toBe("Show");
});

it("sem nada marcado, ou com tudo desligado, o filtro fica igual", () => {
  expect(applyBuildGear(source, source, undefined)).toBe(source);
  expect(applyBuildGear(source, source, { weaponClasses: [] })).toBe(source);
  expect(
    applyBuildGear(source, source, {
      ...build,
      showRares: undefined,
      hideUnused: false,
    }),
  ).toBe(source);
});

it("não escreve lista vazia de classes ou bases", () => {
  for (const defences of [[], ["armour", "evasion", "energyShield"]] as const) {
    const text = serializeFilter(
      applyBuildGear(applyStrictness(full, 6), full, {
        ...build,
        weaponClasses: [],
        defences: [...defences],
      }),
    );
    expect(text).not.toMatch(/(Class|BaseType) ==\s*$/m);
  }
});

it("lê do filtro as classes e as melhores bases", () => {
  const classes = buildWeaponClasses(full);
  expect(classes).toEqual(expect.arrayContaining(["Bows", "Wands", "Foci"]));
  expect(classes).not.toContain("Rings");
  const best = bestRareBases(full);
  expect(best).toEqual(expect.arrayContaining(["Gemini Bow", "Guardian Bow"]));
  expect(best).not.toContain("Warden Bow");
  expect(bestRaresCut(applyStrictness(full, 2)).size).toBe(0);
  expect(bestRaresCut(applyStrictness(full, 4)).has("Guardian Bow")).toBe(true);
});

it("a defesa principal ignora uma peça fora do padrão", () => {
  const event = { evasion: 100 };
  expect(mainDefences([event, event, event, { energyShield: 30 }])).toEqual([
    "evasion",
  ]);
  expect(mainDefences([{ evasion: 90, energyShield: 30 }, event])).toEqual([
    "evasion",
  ]);
  expect(mainDefences([])).toEqual([]);
  expect(fitsDefences(event, ["evasion", "armour"])).toBe(true);
  expect(fitsDefences({ evasion: 9, armour: 9 }, ["evasion"])).toBe(false);
});
