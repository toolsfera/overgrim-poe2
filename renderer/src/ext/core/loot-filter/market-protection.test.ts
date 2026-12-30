import { readPublicFile } from "../../test-support/fixtures";
import {
  hiddenByFilter,
  marketTargets,
  protectMarketItems,
  sameTargets,
} from "./market-protection";
import { parseFilter } from "./parse-filter";
import { simulateItem } from "./simulate";
import { applyStrictness } from "./strictness";
import type { FilterItem } from "./types";

const source = parseFilter(
  readPublicFile("ext-data/loot-filter/default.filter"),
);
const sample: FilterItem = {
  baseType: "Withered Wand",
  itemClass: "Wands",
  rarity: "Unique",
  areaLevel: 82,
  itemLevel: 82,
  identified: false,
  corrupted: false,
  mirrored: false,
  sockets: 0,
  quality: 0,
};

it("restores the original alert only where the selected unique base would be hidden", () => {
  const strict = applyStrictness(source, 6);
  expect(simulateItem(strict, sample).action).toBe("Hide");
  const doc = protectMarketItems(strict, source, { bases: [sample.baseType] });
  expect(simulateItem(doc, sample).action).toBe("Show");
  expect(simulateItem(doc, sample).visuals).toEqual(
    simulateItem(source, sample).visuals,
  );

  for (const item of [
    { ...sample, baseType: "Chiming Staff", itemClass: "Staves" },
    { ...sample, rarity: "Normal" as const },
    {
      ...sample,
      baseType: "Divine Orb",
      itemClass: "Stackable Currency",
      rarity: "Normal" as const,
    },
  ]) {
    expect(simulateItem(doc, item)).toEqual(simulateItem(strict, item));
  }

  const regular = applyStrictness(source, 2);
  expect(
    simulateItem(
      protectMarketItems(regular, source, { bases: [sample.baseType] }),
      sample,
    ),
  ).toEqual(simulateItem(regular, sample));
});

it("diz quais itens cada rigor esconde, igual ao simulador", () => {
  const targets = { bases: [sample.baseType, "Chiming Staff"], items: [] };
  expect(hiddenByFilter(applyStrictness(source, 2), targets).bases.size).toBe(
    0,
  );
  const strict = applyStrictness(source, 6);
  expect(hiddenByFilter(strict, targets).bases.has(sample.baseType)).toBe(true);
  const shown = protectMarketItems(strict, source, targets);
  expect(hiddenByFilter(shown, targets).bases).toEqual(new Set());
});

it("mostra em qualquer rigor uma moeda que o filtro esconderia", () => {
  const orb: FilterItem = {
    ...sample,
    baseType: "Orb of Transmutation",
    itemClass: "Stackable Currency",
    rarity: "Normal",
    itemLevel: undefined,
    stackSize: 1,
  };
  const other = { ...orb, baseType: "Orb of Augmentation" };
  const strict = applyStrictness(source, 6);
  expect(simulateItem(strict, orb).action).toBe("Hide");

  for (const level of [0, 1, 2, 3, 4, 5, 6] as const) {
    const plain = applyStrictness(source, level);
    const doc = protectMarketItems(plain, source, { items: [orb.baseType] });
    expect(simulateItem(doc, orb).action).toBe("Show");
    expect(simulateItem(doc, other)).toEqual(simulateItem(plain, other));
  }
});

it("escolhe pelo preço e só tira quem cai bem abaixo do mínimo", () => {
  const priced = [
    { name: "Temporalis", base: "Silk Robe", divine: 2134 },
    { name: "Omen of Light", divine: 12 },
    { name: "Omen of the Hunt", divine: 8 },
    { name: "Chaos Orb", divine: 0.03 },
  ];
  const first = marketTargets(priced, 10);
  expect(first).toEqual({ bases: ["Silk Robe"], items: ["Omen of Light"] });
  expect(
    marketTargets(priced, 10, { items: ["Omen of the Hunt", "Chaos Orb"] })
      .items,
  ).toEqual(["Omen of Light", "Omen of the Hunt"]);
  expect(sameTargets(first, marketTargets(priced, 10, first))).toBe(true);
});
