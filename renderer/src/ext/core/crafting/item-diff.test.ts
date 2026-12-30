import { describe, expect, it } from "vitest";
import {
  diffItems,
  isSameItem,
  CRAFT_MAX_AGE_MS,
  MAX_ITEMS,
  MAX_STEPS,
  recordSnapshot,
  SINGLE_MAX_AGE_MS,
  type CraftHistory,
  type ItemSnapshot,
  type SnapshotStat,
} from "./item-diff";

const stat = (
  ref: string,
  value?: number,
  type: SnapshotStat["type"] = "explicit",
): SnapshotStat => ({ ref, value, type, label: `${value ?? ""} ${ref}` });

function item(over: Partial<ItemSnapshot> = {}): ItemSnapshot {
  return {
    at: 0,
    name: "Triturador",
    base: "Rattling Sceptre",
    category: "Sceptre",
    itemLevel: 60,
    rarity: "rare",
    corrupted: false,
    stats: [stat("life", 50), stat("mana", 30)],
    props: { quality: 0, sockets: 1 },
    ...over,
  };
}

describe("diffItems", () => {
  it("separa o que entrou, saiu, mudou e ficou", () => {
    const diff = diffItems(
      item(),
      item({ stats: [stat("life", 62), stat("spirit", 10)] }),
    );
    expect(diff.stats.map((stat) => stat.kind)).toEqual([
      "added",
      "removed",
      "changed",
    ]);
    expect(diff.stats[2]).toMatchObject({ delta: 12 });
  });

  it("soma dois mods do mesmo stat", () => {
    const advanced = item({ stats: [stat("life", 30), stat("life", 20)] });
    const simple = item({ stats: [stat("life", 50)] });
    expect(diffItems(advanced, simple).stats.map((stat) => stat.kind)).toEqual([
      "kept",
    ]);
  });

  it.each<[string, Partial<ItemSnapshot>, Partial<ItemSnapshot>]>([
    ["vaal", {}, { corrupted: true, stats: [stat("life", 1)] }],
    ["transmute", { rarity: "normal", stats: [] }, { rarity: "magic" }],
    ["alchemy", { rarity: "normal", stats: [] }, {}],
    ["regal", { rarity: "magic", stats: [stat("life", 50)] }, {}],
    [
      "augment",
      { rarity: "magic", stats: [stat("life", 50)] },
      { rarity: "magic" },
    ],
    ["exalted", { stats: [stat("life", 50)] }, {}],
    ["annul", {}, { stats: [stat("life", 50)] }],
    ["chaos", {}, { stats: [stat("life", 50), stat("fire", 20)] }],
    ["divine", {}, { stats: [stat("life", 60), stat("mana", 31)] }],
    [
      "fracture",
      {},
      { stats: [stat("life", 50, "fractured"), stat("mana", 30)] },
    ],
    ["socket", {}, { props: { quality: 0, sockets: 2 } }],
    ["quality", {}, { props: { quality: 5, sockets: 1 } }],
  ])("reconhece %s", (action, before, after) => {
    expect(diffItems(item(before), item(after)).action).toBe(action);
  });
});

describe("isSameItem", () => {
  it("raro com o mesmo nome é a mesma peça mesmo com outros mods", () => {
    expect(isSameItem(item(), item({ stats: [stat("fire", 1)] }))).toBe(true);
    expect(isSameItem(item(), item({ name: "Outro" }))).toBe(false);
  });

  it("corrompido não volta, raridade não desce e a base não muda", () => {
    expect(isSameItem(item({ corrupted: true }), item())).toBe(false);
    expect(isSameItem(item(), item({ rarity: "magic" }))).toBe(false);
    expect(isSameItem(item(), item({ base: "Omen Sceptre" }))).toBe(false);
    expect(isSameItem(item(), item({ itemLevel: 61 }))).toBe(false);
  });

  it("mágico que virou raro continua sendo a peça se guardou os mods", () => {
    const magic = item({
      rarity: "magic",
      name: "X",
      stats: [stat("life", 50)],
    });
    expect(isSameItem(magic, item())).toBe(true);
    expect(isSameItem(magic, item({ stats: [stat("fire", 9)] }))).toBe(false);
  });
});

describe("recordSnapshot", () => {
  it("junta os passos da mesma peça e ignora a cópia repetida", () => {
    let list = recordSnapshot([], item());
    list = recordSnapshot(list, item({ at: 1 }));
    expect(list[0].steps).toHaveLength(1);
    list = recordSnapshot(list, item({ stats: [stat("life", 99)] }));
    expect(list).toHaveLength(1);
    expect(list[0].steps).toHaveLength(2);
  });

  it("peça vista uma vez sai antes de uma com histórico", () => {
    let list: CraftHistory[] = recordSnapshot([], item());
    list = recordSnapshot(list, item({ stats: [] }));

    for (let i = 0; i < MAX_ITEMS + 5; i++) {
      list = recordSnapshot(list, item({ name: `Item ${i}` }));
    }

    expect(list).toHaveLength(MAX_ITEMS);
    expect(list.some((history) => history.steps.length === 2)).toBe(true);
  });

  it("passando do limite de passos, guarda o começo e os mais novos", () => {
    let list: CraftHistory[] = [];

    for (let i = 0; i < MAX_STEPS + 10; i++) {
      list = recordSnapshot(list, item({ at: i, stats: [stat("life", i)] }));
    }

    const { steps } = list[0];
    expect(steps).toHaveLength(MAX_STEPS);
    expect(steps[0].at).toBe(0);
    expect(steps[steps.length - 1].at).toBe(MAX_STEPS + 9);
  });

  it("peça só olhada sai em um dia; craft parado, em trinta", () => {
    let list = recordSnapshot([], item({ name: "Olhada" }));
    list = recordSnapshot(list, item({ name: "Craft" }));
    list = recordSnapshot(list, item({ name: "Craft", stats: [] }));
    const names = (position: number) =>
      recordSnapshot(list, item({ name: "Nova", at: position })).map(
        (history) => history.steps[0].name,
      );
    expect(names(SINGLE_MAX_AGE_MS)).toEqual(["Nova", "Craft", "Olhada"]);
    expect(names(SINGLE_MAX_AGE_MS + 1)).toEqual(["Nova", "Craft"]);
    expect(names(CRAFT_MAX_AGE_MS + 1)).toEqual(["Nova"]);
  });
});
