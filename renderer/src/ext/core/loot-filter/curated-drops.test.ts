import { readPublicFile } from "../../test-support/fixtures";
import {
  applyCuratedDrops,
  curatedDropVisuals,
  dropStyle,
  CURATION_BATCH_SIZE,
  listCuratableDrops,
  readDropCuration,
} from "./curated-drops";
import { parseFilter } from "./parse-filter";
import { simulateItem } from "./simulate";
import { applyStrictness } from "./strictness";
import type { FilterItem } from "./types";

const source = parseFilter(
  readPublicFile("ext-data/loot-filter/default.filter"),
);
const strict = applyStrictness(source, 6);
const sample: FilterItem = {
  baseType: "Orb of Transmutation",
  itemClass: "Stackable Currency",
  rarity: "Normal",
  areaLevel: 82,
  stackSize: 1,
};

it("restores only the approved drop at the position of its original rule", () => {
  const chosen = listCuratableDrops(strict).find(
    (drop) => drop.baseType === sample.baseType,
  );
  expect(chosen?.hidden).toBe(true);
  expect(simulateItem(strict, sample).action).toBe("Hide");
  const doc = applyCuratedDrops(strict, [
    {
      blockKey: chosen!.blockKey,
      baseType: sample.baseType,
      style: "marker",
    },
  ]);
  const curated = simulateItem(doc, sample);
  expect(curated.action).toBe("Show");
  expect(curated.visuals.minimapIcon).toEqual({
    color: "Purple",
    size: 2,
    shape: "Diamond",
  });
  expect(curated.visuals.sound).toBeUndefined();

  for (const baseType of ["Divine Orb", "Orb of Augmentation"]) {
    const other = { ...sample, baseType };
    expect(simulateItem(doc, other)).toEqual(simulateItem(strict, other));
  }
});

it("rejects drops already protected at tier S and AI selections outside the allowed list", () => {
  const candidates = listCuratableDrops(source);
  expect(candidates.some((drop) => drop.baseType === "Divine Orb")).toBe(false);
  const output = JSON.stringify({
    cards: [
      { item: "Divine Orb", title: "marker", detail: "Already important." },
      {
        item: sample.baseType,
        title: "label",
        detail: "Useful at league start.",
      },
    ],
  });
  expect(
    readDropCuration(output, candidates).map(({ choice }) => choice.baseType),
  ).toEqual([sample.baseType]);
  expect(
    applyCuratedDrops(source, [
      { blockKey: "currency|s|0", baseType: "Divine Orb", style: "marker" },
    ]),
  ).toBe(source);
});

it("accepts a full batch beyond the default AI card limit and deduplicates recommendations", () => {
  const candidates = listCuratableDrops(source);
  const candidate = candidates[0];
  const first = {
    item: candidate.baseType,
    title: "label",
    detail: "Worth spotting.",
  };
  const cards = [
    { ...first, item: "Divine Orb" },
    first,
    first,
    ...candidates.slice(1, CURATION_BATCH_SIZE + 4).map(({ baseType }) => ({
      item: baseType,
      title: "label",
      detail: "Worth spotting.",
    })),
  ];
  const result = readDropCuration(JSON.stringify({ cards }), candidates);
  expect(result.map(({ choice }) => choice.baseType)).toEqual(
    candidates.slice(0, CURATION_BATCH_SIZE).map(({ baseType }) => baseType),
  );
});

it("aplica o estilo da lista a todos e o do item por cima", () => {
  const names = ["Orb of Transmutation", "Chaos Orb"];
  const drops = listCuratableDrops(source).filter((drop) =>
    names.includes(drop.baseType),
  );
  expect(drops).toHaveLength(2);
  const gold = { r: 255, g: 200, b: 0, a: 255 };
  const doc = applyCuratedDrops(
    source,
    drops.map((drop) => ({
      blockKey: drop.blockKey,
      baseType: drop.baseType,
      style: "marker" as const,
      ...(drop.baseType === names[1]
        ? { visuals: { fontSize: 45, minimapIcon: null } }
        : {}),
    })),
    { drops: { borderColor: gold, sound: { id: 6, volume: 300 } } },
  );
  const [all, special] = names.map(
    (baseType) => simulateItem(doc, { ...sample, baseType }).visuals,
  );
  expect(all).toMatchObject({
    borderColor: gold,
    sound: { id: 6, volume: 300 },
    // O que a lista não escolhe continua como o filtro dava ao item.
    fontSize: 40,
    minimapIcon: { color: "Grey" },
  });
  expect(special).toMatchObject({ borderColor: gold, fontSize: 45 });
  expect(special.minimapIcon).toBeUndefined();
  // Uma linha só de cada: o jogo recusa o filtro com linha repetida fora do lugar.
  const curated = doc.items.filter(
    (item) => item.kind === "block" && item.key.startsWith("ec-curation|"),
  );

  for (const block of curated) {
    if (block.kind !== "block") {
      continue;
    }

    const keywords = block.lines
      .filter((line) => !line.commented && line.keyword.startsWith("Set"))
      .map((line) => line.keyword);
    expect(new Set(keywords).size).toBe(keywords.length);
  }
});

it("a categoria ganha da lista, e o item ganha da categoria", () => {
  const styles = {
    "drops": { fontSize: 36, textColor: { r: 1, g: 1, b: 1 } },
    "drops-essence": { fontSize: 42 },
  };
  expect(dropStyle(styles, "currency")).toEqual(styles.drops);
  expect(dropStyle(styles, "essence")).toEqual({
    fontSize: 42,
    textColor: { r: 1, g: 1, b: 1 },
  });
  expect(dropStyle(undefined, "omen")).toEqual({});
  const essence = listCuratableDrops(source).find(
    (drop) => drop.group === "essence",
  )!;
  const [block] = applyCuratedDrops(
    source,
    [
      {
        blockKey: essence.blockKey,
        baseType: essence.baseType,
        style: "label",
      },
    ],
    styles,
  ).items.filter((i) => i.kind === "block" && i.key.startsWith("ec-curation|"));
  expect(JSON.stringify(block)).toContain("SetFontSize 42");
  expect(
    curatedDropVisuals(essence, "label", dropStyle(styles, "essence"), {
      fontSize: 45,
    }).fontSize,
  ).toBe(45);
});
