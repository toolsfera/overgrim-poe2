import { beforeAll, describe, expect, it } from "vitest";
import { parseClipboard } from "@/parser";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseModTierData } from "../../core/crafting/mod-tiers";
import { readPublicFile } from "../../test-support/fixtures";
import { buildModTierRows } from "./mod-tier-rows";

const data = parseModTierData(
  readPublicFile("ext-data/crafting/mod-tiers.json"),
)._unsafeUnwrap();

const ROBE = `Item Class: Body Armours
Rarity: Rare
Doom Shell
Silk Robe
--------
Energy Shield: 40
--------
Item Level: 60
--------
{ Prefix Modifier "Robust" (Tier: 6) — Life }
+125(120-139) to maximum Life
{ Suffix Modifier "of the Furnace" (Tier: 3) — Elemental, Fire, Resistance }
+33(31-35)% to Fire Resistance
`;

const t = (key: string, ...args: unknown[]) =>
  `${key}${args.length ? JSON.stringify(args[0]) : ""}`;

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("buildModTierRows", () => {
  it("uma linha por mod, ligada ao mod do item, com status e roll", () => {
    const item = parseClipboard(ROBE)._unsafeUnwrap();
    const rows = buildModTierRows(item, data, t, String);
    expect(rows).toHaveLength(2);
    expect(rows[0].modifier).toBe(item.newMods[0]);
    expect(rows[1].modifier).toBe(item.newMods[1]);
    expect(rows[1]).toMatchObject({ rank: 3, total: 8, status: "cap" });
    expect(rows[1].rollPct).toBe(50);
    expect(rows[1].rollLevel).toBe("mid");
    expect(rows[0].statusText).toContain("can_reach");
    expect(rows[0].status).toBe("reach");
  });
});
