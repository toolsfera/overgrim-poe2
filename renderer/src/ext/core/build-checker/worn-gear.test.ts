import { describe, expect, it } from "vitest";
import type { CharacterSnapshot, SnapshotItem } from "./types";
import {
  activeWorn,
  applyWorn,
  estimateStats,
  placeWorn,
  type WornItem,
} from "./worn-gear";

const ring = (name: string, mods: string[] = []) => ({
  rarity: "rare" as const,
  name,
  baseType: "Iron Ring",
  implicits: [],
  mods,
});
const pob: SnapshotItem[] = [
  { slot: "ring1", ...ring("Old One", ["+20 to maximum Life"]) },
  { slot: "ring2", ...ring("Old Two") },
  { slot: "weapon2", rarity: "normal", baseType: "Focus" },
];
const RINGS = ["ring1", "ring2"] as const;
let position = 0;
const put = (worn: WornItem[], name: string) =>
  placeWorn(worn, pob, RINGS, { item: ring(name), label: name, at: ++position })
    .worn;
const names = (worn: WornItem[]) =>
  Object.fromEntries(worn.map((item) => [item.item.slot, item.label]));

describe("placeWorn", () => {
  it("dois anéis novos vão um para cada dedo", () => {
    expect(names(put(put([], "A"), "B"))).toEqual({ ring1: "A", ring2: "B" });
  });

  it("a mesma peça de novo passa para o outro dedo", () => {
    expect(names(put(put([], "A"), "A"))).toEqual({ ring2: "A" });
    expect(names(put(put(put([], "A"), "B"), "A"))).toEqual({
      ring1: "B",
      ring2: "A",
    });
  });

  it("um terceiro anel sai no lugar do mais antigo", () => {
    const three = put(put(put([], "A"), "B"), "C");
    expect(names(three)).toEqual({ ring1: "C", ring2: "B" });
    // C de novo: inverte de lugar com B.
    expect(names(put(three, "C"))).toEqual({ ring1: "B", ring2: "C" });
  });

  it("usa primeiro o lugar vazio", () => {
    const { placed } = placeWorn([], [pob[0]], RINGS, {
      item: ring("A"),
      label: "A",
      at: 1,
    });
    expect(placed.item.slot).toBe("ring2");
  });
});

describe("activeWorn", () => {
  it("a troca sai quando o PoB muda aquele lugar, e só ele", () => {
    const worn = put(put([], "A"), "B");
    const imported = [
      { slot: "ring1" as const, ...ring("A") },
      ...pob.slice(1),
    ];
    expect(names(activeWorn(worn, imported))).toEqual({ ring2: "B" });
  });
});

describe("applyWorn", () => {
  const character = {
    level: 40,
    skills: [],
    items: pob,
    stats: { life: 500 },
  } as CharacterSnapshot;

  it("troca a peça, ajusta a vida e mantém o original intacto", () => {
    const { worn } = placeWorn([], pob, ["ring1"], {
      item: ring("A", ["+50 to maximum Life"]),
      label: "A",
      at: 1,
    });
    const out = applyWorn(character, worn);
    expect(out.items.find((i) => i.slot === "ring1")?.name).toBe("A");
    expect(out.items).toHaveLength(3);
    expect(out.stats.life).toBe(530);
    expect(character.stats.life).toBe(500);
  });

  it("arma de duas mãos esvazia a outra mão", () => {
    const { worn } = placeWorn([], pob, ["weapon1"], {
      item: { rarity: "normal", baseType: "Staff" },
      label: "Staff",
      at: 1,
      clearsOffhand: true,
    });
    expect(applyWorn(character, worn).items.map((i) => i.slot)).toEqual([
      "ring1",
      "ring2",
      "weapon1",
    ]);
  });
});

describe("estimateStats", () => {
  const item = (mods: string[], extra = {}): SnapshotItem => ({
    slot: "belt",
    mods,
    ...extra,
  });

  it("conta a sobra de resistência acima do limite", () => {
    const stats = { fireResist: 75, fireResistOverCap: 12, coldResist: 60 };
    const old = item(["+30% to Fire Resistance"]);
    expect(
      estimateStats(stats, [old], item(["+20% to all Elemental Resistances"])),
    ).toMatchObject({ fireResist: 75, fireResistOverCap: 2, coldResist: 75 });
    expect(estimateStats(stats, [old], item([]))).toMatchObject({
      fireResist: 57,
      fireResistOverCap: 0,
    });
  });

  it("sem saber a sobra, não acusa perda de quem está no limite", () => {
    expect(
      estimateStats(
        { fireResist: 75 },
        [item(["+5% to Fire Resistance"])],
        item([]),
      ).fireResist,
    ).toBe(75);
  });

  it("ignora aliados, condições e máximos de resistência", () => {
    const stats = { life: 100, fireResist: 40, fireResistOverCap: 0 };
    expect(
      estimateStats(
        stats,
        [],
        item([
          "Allies in your Presence have +10% to all Elemental Resistances",
          "+3% to all Maximum Elemental Resistances",
          "+50 to maximum Life while on Low Life",
        ]),
      ),
    ).toEqual(stats);
  });

  it("não soma duas vezes o escudo que a peça já mostra", () => {
    expect(
      estimateStats(
        { energyShield: 200 },
        [item([], { energyShield: 50 })],
        item(["+30 to maximum Energy Shield"], { energyShield: 90 }),
      ).energyShield,
    ).toBe(240);
  });
});
