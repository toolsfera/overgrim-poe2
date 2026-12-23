import { readPublicFile } from "../../test-support/fixtures";
import { applyOverrides } from "./customize";
import { parseFilter } from "./parse-filter";
import { listResaleBases } from "./resale-bases";

const doc = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

describe("listResaleBases", () => {
  const bases = listResaleBases(doc);
  const byName = new Map(bases.map((base) => [base.baseType, base]));

  it("lê as bases que o filtro destaca por valor, sem repetir", () => {
    expect(byName.size).toBe(bases.length);
    expect(byName.get("Obliterator Bow")).toMatchObject({
      group: "top",
      minItemLevel: 82,
    });
    expect(byName.get("Amethyst Ring")).toMatchObject({
      group: "good",
      minItemLevel: 81,
    });
    expect(byName.get("Heavy Belt")?.group).toBe("chance");
    expect(byName.get("Dusk Ring")?.group).toBe("exotic");
    expect(byName.has("Breach Ring")).toBe(false);
  });

  it("junta os tiers da mesma base: o melhor e o menor nível", () => {
    expect(byName.get("Ancestral Tiara")).toMatchObject({
      group: "top",
      minItemLevel: 82,
      alsoFrom: 79,
    });
    const gold = byName.get("Gold Amulet");
    expect(gold).toMatchObject({ group: "good", minItemLevel: 79 });
    expect(gold?.alsoFrom).toBeUndefined();
  });

  it("deixa de fora o tier que o jogador escondeu", () => {
    const { doc: hidden } = applyOverrides(doc, {
      tiers: { "chancing|chancea|0": { visible: false } },
      moves: [],
    });
    const names = listResaleBases(hidden).map((base) => base.baseType);
    expect(names).not.toContain("Heavy Belt");
  });
});
