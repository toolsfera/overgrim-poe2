import { describe, expect, it } from "vitest";
import {
  baseClasses,
  isRunicVariant,
  parseBaseData,
  sortBases,
  statColumns,
} from "./bases";

const JSON_DATA = JSON.stringify({
  source: { from: "teste" },
  bases: [
    {
      name: "Dualstring Bow",
      type: "Bow",
      level: 28,
      dex: 52,
      sockets: 4,
      implicits: [
        "Bow Attacks have +50% Surpassing chance to fire an additional Projectile",
      ],
      weapon: { physical: [19, 35], crit: 5, aps: 1.15 },
    },
    {
      name: "Crude Bow",
      type: "Bow",
      level: 1,
      weapon: { physical: [6, 9], fire: [2, 4], crit: 5, aps: 1.2 },
    },
    {
      name: "Lattice Sandals",
      type: "Boots",
      subType: "Energy Shield",
      level: 16,
      int: 23,
      armour: { energyShield: 27 },
    },
    {
      name: "Staunching Charm",
      type: "Charm",
      level: 18,
      flask: {
        duration: 3,
        chargesUsed: 30,
        chargesMax: 40,
        buff: ["You are Immune to Bleeding"],
      },
    },
  ],
});

function data() {
  const result = parseBaseData(JSON_DATA);

  if (result.isErr()) {
    throw new Error(JSON.stringify(result.error));
  }

  return result.value;
}

describe("parseBaseData", () => {
  it("lê defesas, dano, requisitos e frascos", () => {
    const [bow, crude, boots, charm] = data();
    expect(bow).toMatchObject({
      name: "Dualstring Bow",
      level: 28,
      dex: 52,
      str: 0,
      sockets: 4,
      damage: [{ kind: "physical", min: 19, max: 35 }],
      stats: { damage: 27, crit: 5, aps: 1.15, dps: 31.1 },
    });
    expect(crude.stats.damage).toBe(10.5);
    expect(crude.damage.map((damage) => damage.kind)).toEqual([
      "physical",
      "fire",
    ]);
    expect(boots.stats).toEqual({ energyShield: 27 });
    expect(boots.subType).toBe("Energy Shield");
    expect(charm).toMatchObject({
      chargesUsed: 30,
      stats: { duration: 3, charges: 40 },
      buffs: ["You are Immune to Bleeding"],
    });
  });

  it("aponta o campo errado", () => {
    const result = parseBaseData(
      JSON.stringify({ bases: [{ name: "X", type: "Bow", level: "1" }] }),
    );
    expect(result.isErr() && result.error).toMatchObject({
      path: "$.bases[0].level",
    });
  });
});

describe("consulta", () => {
  it("conta classes e escolhe as colunas com valor", () => {
    const list = data();
    expect(baseClasses(list).get("Bow")).toBe(2);
    expect(statColumns(list.filter((item) => item.type === "Bow"))).toEqual([
      "damage",
      "crit",
      "aps",
      "dps",
    ]);
  });

  it("ordena por coluna e deixa quem não tem valor no fim", () => {
    const list = data();
    expect(sortBases(list, "dps", "desc").map((base) => base.name)).toEqual([
      "Dualstring Bow",
      "Crude Bow",
      "Lattice Sandals",
      "Staunching Charm",
    ]);
    expect(sortBases(list, "name", "asc").map((base) => base.name)[0]).toBe(
      "Crude Bow",
    );
  });

  it("reconhece as variantes rúnicas da liga", () => {
    expect(isRunicVariant("Runeforged Lattice Sandals")).toBe(true);
    expect(isRunicVariant("Runemastered Veridical Chain")).toBe(true);
    expect(isRunicVariant("Lattice Sandals")).toBe(false);
  });
});
