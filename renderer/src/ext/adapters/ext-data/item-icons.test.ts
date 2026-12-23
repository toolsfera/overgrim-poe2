import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init, ITEM_BY_REF, ITEMS_ITERATOR } from "@/assets/data";
import { itemIcon, uniqueIcon } from "../ee2-data/crafting-text";
import { withItemIcon } from "./item-icons";

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("ícones que faltam no EE2", () => {
  it("preenche bases, únicos e gemas sem trocar os que já existem", () => {
    expect(itemIcon("Khanda")).toMatch(/2HSword05\.webp$/);
    expect(itemIcon("Aberrant Sledge")).toMatch(
      /^https:\/\/web\.poecdn\.com\//,
    );
    expect(uniqueIcon("Abyssus")).toMatch(/^https:/);
    expect(ITEM_BY_REF("GEM", "Sandblast")?.[0].icon).toMatch(/^https:/);
    const own = { namespace: "ITEM", refName: "Khanda", icon: "https://x/y" };
    expect(withItemIcon(own).icon).toBe("https://x/y");
  });

  it("acha a base do filtro que o EE2 não conhece", () => {
    expect(ITEM_BY_REF("ITEM", "Primordial Blade")).toBeUndefined();
    expect(itemIcon("Primordial Blade")).toMatch(/^https:/);
    expect(itemIcon("Isto não existe")).toBeUndefined();
  });

  it("nenhum equipamento fica sem ícone", () => {
    const missing = [...ITEMS_ITERATOR('": "ITEM"')].filter(
      (item) => !item.icon.startsWith("https://"),
    );
    expect(missing.map((item) => item.refName)).toEqual([]);
  });
});
