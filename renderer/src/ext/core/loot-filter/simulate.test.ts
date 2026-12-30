import { readPublicFile } from "../../test-support/fixtures";
import { parseFilter } from "./parse-filter";
import { simulateItem } from "./simulate";
import { applyStrictness } from "./strictness";
import type { FilterItem } from "./types";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));
const doc = applyStrictness(soft, 0);

describe("simulateItem no filtro real", () => {
  it("Divine Orb cai no bloco S de currency, em vermelho com ícone no mapa", () => {
    const result = simulateItem(doc, {
      itemClass: "Stackable Currency",
      baseType: "Divine Orb",
      rarity: "Normal",
      areaLevel: 70,
      stackSize: 1,
    });
    expect(result.decidedBy?.key.startsWith("currency|s|")).toBe(true);
    expect(result.action).toBe("Show");
    expect(result.visuals.textColor).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(result.visuals.minimapIcon).toEqual({
      size: 0,
      color: "Red",
      shape: "Star",
    });
  });

  it("arco raro da campanha é decidido por um bloco de leveling", () => {
    const result = simulateItem(doc, {
      itemClass: "Bows",
      baseType: "Crude Bow",
      rarity: "Rare",
      areaLevel: 5,
      itemLevel: 5,
      identified: false,
    });
    expect(result.decidedBy?.key.startsWith("leveling->")).toBe(true);
    expect(result.action).toBe("Show");
  });

  it("anel raro de endgame é decidido por algum bloco", () => {
    const result = simulateItem(doc, {
      itemClass: "Rings",
      baseType: "Gold Ring",
      rarity: "Rare",
      areaLevel: 80,
      itemLevel: 82,
      identified: false,
      width: 1,
      height: 1,
    });
    expect(result.decidedBy).not.toBeNull();
    expect(["Show", "Hide", "Minimal"]).toContain(result.action);
  });

  it("waystone tier 15 é decidido por um bloco de waystone", () => {
    const result = simulateItem(doc, {
      itemClass: "Waystones",
      baseType: "Waystone (Tier 15)",
      waystoneTier: 15,
      rarity: "Rare",
      areaLevel: 79,
    });
    expect(result.decidedBy?.type?.startsWith("waystone")).toBe(true);
  });

  it("decorador de waystone com Continue soma o visual ao do bloco que decide", () => {
    const result = simulateItem(doc, {
      itemClass: "Waystones",
      baseType: "Waystone (Tier 15)",
      waystoneTier: 15,
      rarity: "Rare",
      areaLevel: 79,
    });
    expect(result.continued.length).toBeGreaterThan(0);
    expect(result.continued.map((block) => block.tier)).toContain("decomap1");
    // fonte 42 vem do decorador, a menos que o bloco final a sobrescreva
    expect(result.visuals.fontSize).toBeDefined();
    expect(result.visuals.borderColor).toBeDefined();
  });
});

describe("simulateItem em filtros pequenos", () => {
  const item: FilterItem = {
    itemClass: "Rings",
    baseType: "Gold Ring",
    rarity: "Rare",
    areaLevel: 70,
    itemLevel: 80,
  };

  it("Continue passa adiante e o campo não sobrescrito sobrevive", () => {
    const small = parseFilter(
      [
        "Show # $type->a $tier->deco",
        '\tClass == "Rings"',
        "\tSetBorderColor 1 2 3",
        "\tSetFontSize 30",
        "\tContinue",
        "",
        "Show # $type->a $tier->main",
        "\tRarity >= Rare",
        "\tItemLevel >= 78",
        "\tSetFontSize 40",
        "",
        "Hide # $type->a $tier->never",
        "",
      ].join("\n"),
    );
    const result = simulateItem(small, item);
    expect(result.continued.map((block) => block.tier)).toEqual(["deco"]);
    expect(result.decidedBy?.tier).toBe("main");
    expect(result.visuals.fontSize).toBe(40);
    expect(result.visuals.borderColor).toEqual({ r: 1, g: 2, b: 3 });
  });

  it("palavra de condição desconhecida casa e fica em unevaluated", () => {
    const small = parseFilter(
      ["Show # $type->a $tier->x", '\tHasExplicitMod "of Haste"', ""].join(
        "\n",
      ),
    );
    const result = simulateItem(small, item);
    expect(result.decidedBy).not.toBeNull();
    expect(result.unevaluated).toEqual(["HasExplicitMod"]);
  });

  it("palavra desconhecida de bloco que não casou não entra em unevaluated", () => {
    const small = parseFilter(
      [
        "Show # $type->a $tier->x",
        '\tClass == "Bows"',
        '\tHasExplicitMod "of Haste"',
        "",
      ].join("\n"),
    );
    const result = simulateItem(small, item);
    expect(result.decidedBy).toBeNull();
    expect(result.unevaluated).toEqual([]);
  });

  it("sem bloco que case, mostra com o visual padrão", () => {
    const small = parseFilter(
      ["Hide # $type->a $tier->x", '\tClass == "Bows"', ""].join("\n"),
    );
    const result = simulateItem(small, item);
    expect(result.decidedBy).toBeNull();
    expect(result.action).toBe("Show");
    expect(result.visuals).toEqual({});
  });

  it("ignora bloco e linha comentados", () => {
    const small = parseFilter(
      [
        "#Hide # $type->a $tier->off",
        '#\tClass == "Rings"',
        "",
        "Show # $type->a $tier->on",
        '\tClass == "Rings"',
        '#\tClass == "Bows"',
        "",
      ].join("\n"),
    );
    expect(simulateItem(small, item).decidedBy?.tier).toBe("on");
  });

  it("operadores: == exato, sem operador contém, ! nega, campo ausente não casa", () => {
    const run = (cond: string) =>
      simulateItem(parseFilter(`Show # $type->a $tier->x\n\t${cond}\n`), item)
        .decidedBy !== null;
    expect(run('BaseType == "Gold"')).toBe(false);
    expect(run('BaseType "Gold"')).toBe(true);
    expect(run('Class != "Rings"')).toBe(false);
    expect(run("Rarity <= Magic")).toBe(false);
    expect(run("Rarity Normal Rare")).toBe(true);
    expect(run("ItemLevel > 80")).toBe(false);
    expect(run("Quality >= 1")).toBe(false);
    expect(run("Corrupted False")).toBe(false);
  });
});
