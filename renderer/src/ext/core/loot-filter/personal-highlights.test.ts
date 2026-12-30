import { readPublicFile } from "../../test-support/fixtures";
import { parseFilter } from "./parse-filter";
import {
  applyPersonalHighlights,
  HIGHLIGHT_BORDERS,
} from "./personal-highlights";
import { serializeFilter } from "./serialize";
import { simulateItem } from "./simulate";
import { applyStrictness } from "./strictness";
import type { FilterItem, PersonalHighlight, StrictnessLevel } from "./types";

const source = parseFilter(
  readPublicFile("ext-data/loot-filter/default.filter"),
);
const basetype: PersonalHighlight = {
  baseType: "Suede Bracers",
  itemClass: "Gloves",
  minItemLevel: 80,
  purpose: "craft",
};
const sample: FilterItem = {
  baseType: basetype.baseType,
  itemClass: basetype.itemClass,
  rarity: "Normal",
  areaLevel: 82,
  itemLevel: 80,
  corrupted: false,
  mirrored: false,
  sockets: 0,
  quality: 0,
};
const levels: StrictnessLevel[] = [0, 1, 2, 3, 4, 5, 6];

describe("applyPersonalHighlights", () => {
  it.each(levels)(
    "realça só a base normal escolhida a partir do ilvl no rigor %i",
    (level) => {
      const base = applyStrictness(source, level);
      const custom = applyPersonalHighlights(base, {
        enabled: true,
        entries: [basetype],
      });
      const result = simulateItem(custom, sample);
      expect(result.action).toBe("Show");
      expect(result.visuals.borderColor).toEqual(HIGHLIGHT_BORDERS.craft);
      expect(result.visuals.sound).toBeUndefined();
      expect(result.visuals.minimapIcon).toBeUndefined();
      expect(result.visuals.effect).toBeUndefined();

      for (const item of [
        { ...sample, itemLevel: 79 },
        { ...sample, corrupted: true },
        { ...sample, mirrored: true },
        { ...sample, rarity: "Magic" as const },
        { ...sample, rarity: "Rare" as const },
      ]) {
        expect(simulateItem(custom, item)).toEqual(simulateItem(base, item));
      }

      const exported = parseFilter(serializeFilter(custom));
      expect(simulateItem(exported, sample).visuals).toEqual(result.visuals);
    },
  );

  it("preserva moeda valiosa e único mesmo com alvos da mesma base", () => {
    const base = applyStrictness(source, 2);
    const priority: FilterItem[] = [
      { ...sample, baseType: "Divine Orb", itemClass: "Stackable Currency" },
      {
        ...sample,
        baseType: "Withered Wand",
        itemClass: "Wands",
        rarity: "Unique",
      },
    ];
    const entries: PersonalHighlight[] = priority.map(
      ({ baseType, itemClass }) => ({
        baseType,
        itemClass,
        minItemLevel: 1,
        purpose: "market",
      }),
    );
    const custom = applyPersonalHighlights(base, { enabled: true, entries });

    for (const item of priority) {
      expect(simulateItem(base, item).visuals.sound).toBeDefined();
      expect(simulateItem(custom, item)).toEqual(simulateItem(base, item));
    }
  });

  it("deixa um alerta prioritário de base normal no ponto original do filtro", () => {
    const priority = parseFilter(
      [
        "Show # $type->endgame->normalcraft->any $tier->prioritario !gear_unstyled",
        '\tBaseType == "Suede Bracers"',
        "\tRarity Normal",
        "\tPlayAlertSound 6 300",
        "\tMinimapIcon 0 Red Star",
        "\tPlayEffect Red",
        "",
        serializeFilter(source),
      ].join("\n"),
    );
    const custom = applyPersonalHighlights(priority, {
      enabled: true,
      entries: [basetype],
    });
    expect(simulateItem(custom, sample)).toEqual(
      simulateItem(priority, sample),
    );
  });

  it("usa o filtro original com destaques desligados ou sem regra compatível", () => {
    expect(
      applyPersonalHighlights(source, { enabled: false, entries: [basetype] }),
    ).toBe(source);
    const other = parseFilter("Hide\n\tRarity Normal\n");
    expect(
      serializeFilter(
        applyPersonalHighlights(other, { enabled: true, entries: [basetype] }),
      ),
    ).toBe(serializeFilter(other));
  });
});

it("usa o estilo do motivo e, por cima, o da base", () => {
  const styles = {
    craft: { backgroundColor: { r: 9, g: 9, b: 9, a: 255 }, fontSize: 40 },
    build: { fontSize: 20 },
  };
  const apply = (entry: PersonalHighlight) =>
    simulateItem(
      applyPersonalHighlights(
        applyStrictness(source, 3),
        { enabled: true, entries: [entry] },
        styles,
      ),
      sample,
    ).visuals;
  expect(apply(basetype)).toMatchObject({
    borderColor: HIGHLIGHT_BORDERS.craft,
    backgroundColor: styles.craft.backgroundColor,
    fontSize: 40,
  });
  expect(
    apply({
      ...basetype,
      visuals: { fontSize: 45, sound: { id: 2, volume: 300 } },
    }),
  ).toMatchObject({
    backgroundColor: styles.craft.backgroundColor,
    fontSize: 45,
    sound: { id: 2, volume: 300 },
  });
});
