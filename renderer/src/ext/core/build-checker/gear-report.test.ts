import { describe, expect, it } from "vitest";
import type { SlotRecommendations } from "../build-plan/slot-priorities";
import { parseStatPriority } from "../build-plan/stat-priority";
import type { BaseItem } from "../reference/bases";
import {
  defenceReport,
  gearReport,
  urgentSlots,
  type GearRow,
} from "./gear-report";
import type { FundamentalsRules } from "./rules";
import type { SnapshotItem } from "./types";

const rules = {
  pool: [
    { level: 1, minimum: 100 },
    { level: 100, minimum: 1090 },
  ],
  resistances: {
    elementalCap: 75,
    chaosTargets: [{ fromLevel: 40, minimum: 0 }],
  },
  gems: { skillGemLevel: [], unusedSpiritWarnAt: 30 },
  slots: { levelingItemGap: 20 },
} as unknown as FundamentalsRules;

const base = (name: string, level: number, value: number): BaseItem =>
  ({
    name,
    type: "Helmet",
    subType: "Energy Shield",
    level,
    str: 0,
    dex: 0,
    int: 0,
    stats: { energyShield: value },
    implicits: [],
  }) as unknown as BaseItem;

const bases = [base("Twig Circlet", 1, 10), base("Jade Tiara", 40, 50)];
const guide: SlotRecommendations = {
  helmet: {
    baseType: "Twig Circlet",
    priorities: [
      parseStatPriority(1, "+# to maximum Life"),
      parseStatPriority(2, "+#% to Fire Resistance"),
      parseStatPriority(3, "+# to Intelligence"),
    ],
  },
};
const helmet = (over: Partial<SnapshotItem>): SnapshotItem => ({
  slot: "helmet",
  rarity: "rare",
  baseType: "Jade Tiara",
  requiredLevel: 40,
  mods: [],
  ...over,
});
const report = (items: SnapshotItem[], slots = guide) =>
  gearReport({ level: 44, items, stats: {} }, bases, slots, 20);
const helmetRow = (items: SnapshotItem[], slots = guide) =>
  report(items, slots).find((row) => row.slot === "helmet")!;

describe("defenceReport", () => {
  it("shows every defence, good or bad, against the target of the level", () => {
    const rows = defenceReport(
      {
        level: 50,
        stats: {
          life: 300,
          energyShield: 100,
          fireResist: 75,
          coldResist: 60,
          lightningResist: 10,
          chaosResist: -20,
          spiritUnreserved: 40,
        },
      },
      rules,
    );
    expect(rows.map((row) => [row.id, row.state])).toEqual([
      ["pool", "bad"],
      ["fire", "ok"],
      ["cold", "low"],
      ["lightning", "bad"],
      ["chaos", "low"],
      ["spirit", "low"],
    ]);
  });

  it("leaves out what the source did not report", () => {
    expect(defenceReport({ level: 50, stats: {} }, rules)).toEqual([]);
  });
});

describe("gearReport", () => {
  it("puts the empty slots first and the good pieces last", () => {
    const rows = report([
      helmet({
        mods: [
          "+80 to maximum Life",
          "+30% to Fire Resistance",
          "+20 to Intelligence",
        ],
      }),
    ]);
    expect(rows[0].gear).toBe("empty");
    expect(rows.at(-1)).toMatchObject({ slot: "helmet", gear: "good" });
  });

  it("marks which guide mods the piece has", () => {
    const row = helmetRow([helmet({ mods: ["+30% to Fire Resistance"] })]);
    expect(row.wanted.map((mod) => mod.have)).toEqual([
      [],
      ["+30% to Fire Resistance"],
      [],
    ]);
    expect(row).toMatchObject({ matched: 1, gear: "improve" });
  });

  it("asks to replace a piece with none of the guide mods", () => {
    expect(helmetRow([helmet({})]).gear).toBe("replace");
  });

  it("asks to replace a piece far below the character level", () => {
    const row = helmetRow([
      helmet({
        baseType: "Twig Circlet",
        requiredLevel: 1,
        mods: ["+80 to maximum Life", "+30% to Fire Resistance"],
      }),
    ]);
    expect(row).toMatchObject({ gear: "replace", outdatedBy: 43 });
  });

  it("wants the unique of the guide, and is happy once it is worn", () => {
    const slots = {
      helmet: { priorities: [], uniqueName: "Crown of the Pale King" },
    };
    expect(helmetRow([helmet({})], slots).gear).toBe("replace");
    expect(
      helmetRow(
        [helmet({ rarity: "unique", name: "Crown of the Pale King" })],
        slots,
      ).gear,
    ).toBe("good");
  });
});

describe("urgentSlots", () => {
  const row = (over: object, matched = 0, total = 0) =>
    ({
      gear: "replace",
      matched,
      wanted: Array.from({ length: total }),
      item: { rarity: "rare" },
      ...over,
    }) as unknown as GearRow;

  it("três no máximo: vazio, depois a de menos mods e, no empate, a mais velha", () => {
    const rows = [
      row({ slot: "belt", outdatedBy: 10 }, 2, 6),
      row({ slot: "helmet", outdatedBy: 36 }, 2, 6),
      row({ slot: "weapon2" }, 1, 4),
      row({ slot: "ring1", gear: "empty", item: undefined }),
      row({ slot: "boots", guideUnique: "Bones of Ullr" }, 0, 1),
      row({ slot: "gloves", gear: "improve" }, 0, 6),
    ];
    expect([...urgentSlots(rows)]).toEqual(["ring1", "weapon2", "helmet"]);
  });

  it("nada a trocar, nada em vermelho", () => {
    expect(urgentSlots([row({ slot: "belt", gear: "good" })]).size).toBe(0);
  });
});
