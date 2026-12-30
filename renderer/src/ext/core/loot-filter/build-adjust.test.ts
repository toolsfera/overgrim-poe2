import { readPublicFile } from "../../test-support/fixtures";
import {
  applyBuildAdjust,
  buildHiddenTiers,
  weaponClassesInFilter,
} from "./build-adjust";
import { blocksOf, parseFilter } from "./parse-filter";

const doc = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

function actionOf(document: typeof doc, tier: string, type: string): string {
  return blocksOf(document).find(
    (block) => block.tier === tier && block.type === type,
  )!.action;
}

describe("buildHiddenTiers", () => {
  it("com arcos mantém o bloco de arcos e esconde o de varinhas", () => {
    const hidden = buildHiddenTiers(doc, ["Bows"]);
    const keys = blocksOf(doc)
      .filter((block) => hidden.includes(block.key))
      .map((block) => block.tier);
    expect(keys).toContain("wands");
    expect(keys).not.toContain("bows");
  });

  it("aljavas são uma classe própria (Quivers)", () => {
    const hidden = (weaponClasses: string[]) =>
      blocksOf(doc)
        .filter((block) =>
          buildHiddenTiers(doc, weaponClasses).includes(block.key),
        )
        .map((block) => block.tier);
    expect(hidden(["Bows"])).toContain("quivers");
    expect(hidden(["Bows", "Quivers"])).not.toContain("quivers");
    expect(hidden(["Bows", "Quivers"])).not.toContain("bows");
  });

  it("lista vazia não esconde nada", () => {
    expect(buildHiddenTiers(doc, [])).toEqual([]);
  });
});

describe("applyBuildAdjust", () => {
  it("esconde varinhas e mantém arcos visíveis", () => {
    const out = applyBuildAdjust(doc, ["Bows"]);
    expect(actionOf(out, "wands", "leveling->rare->weapons")).toBe("Hide");
    expect(actionOf(out, "bows", "leveling->rare->weapons")).toBe("Show");
  });

  it("não altera o documento de entrada", () => {
    applyBuildAdjust(doc, ["Bows"]);
    expect(actionOf(doc, "wands", "leveling->rare->weapons")).toBe("Show");
  });
});

describe("weaponClassesInFilter", () => {
  it("lista as classes de arma da campanha", () => {
    const classes = weaponClassesInFilter(doc);
    expect(classes).toContain("Bows");
    expect(classes).toContain("Wands");
    expect([...classes].sort()).toEqual(classes);
  });
});
