import { readPublicFile } from "../../test-support/fixtures";
import { applyOverrides, isExactBaseLine, withBaseMove } from "./customize";
import { blocksOf, parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import { applyStrictness } from "./strictness";

const text = readPublicFile("ext-data/loot-filter/default.filter");
const doc = parseFilter(text);

function block(document: typeof doc, key: string) {
  return blocksOf(document).find((block) => block.key === key)!;
}

function baseLine(document: typeof doc, key: string): string {
  return block(document, key).lines.find((line) => line.keyword === "BaseType")!
    .text;
}

describe("applyOverrides", () => {
  it("esconde um bloco", () => {
    const { doc: out } = applyOverrides(doc, {
      tiers: { "currency|e|0": { visible: false } },
      moves: [],
    });
    expect(block(out, "currency|e|0").action).toBe("Hide");
  });

  it("força Show em bloco escondido pelo rigor", () => {
    const strict = applyStrictness(doc, 6);
    const hidden = blocksOf(strict).find(
      (block) => block.action === "Hide" && !block.commented,
    )!;
    const { doc: out } = applyOverrides(strict, {
      tiers: { [hidden.key]: { visible: true } },
      moves: [],
    });
    expect(block(out, hidden.key).action).toBe("Show");
    expect(block(out, hidden.key).lines.length).toBe(hidden.lines.length);
  });

  it("descomenta bloco comentado ao forçar Show", () => {
    const strict = applyStrictness(doc, 6);
    const muted = blocksOf(strict).find((block) => block.commented)!;
    const { doc: out } = applyOverrides(strict, {
      tiers: { [muted.key]: { visible: true } },
      moves: [],
    });
    expect(block(out, muted.key).commented).toBe(false);
    expect(block(out, muted.key).lines.every((line) => !line.commented)).toBe(
      true,
    );
  });

  it("move uma base para outro tier, em ordem alfabética", () => {
    const from = blocksOf(doc).find(
      (block) =>
        block.type === "currency" &&
        block.key !== "currency|b|0" &&
        !block.commented &&
        block.lines.some(
          (line) =>
            line.keyword === "BaseType" && line.text.includes('"Regal Orb"'),
        ),
    )!;
    const { doc: out, orphans } = applyOverrides(doc, {
      tiers: {},
      moves: [{ baseType: "Regal Orb", from: from.key, to: "currency|b|0" }],
    });
    expect(orphans).toEqual([]);
    expect(baseLine(out, from.key)).not.toContain('"Regal Orb"');
    const target = baseLine(out, "currency|b|0");
    expect(target).toContain('"Regal Orb"');
    const values = [...target.matchAll(/"([^"]*)"/g)].map((match) => match[1]);
    expect(values).toEqual([...values].sort());
    expect(serializeFilter(out)).toContain('"Regal Orb"');
  });

  it("comenta o bloco que ficou sem bases", () => {
    const exact = blocksOf(doc).filter(
      (block) =>
        !block.commented && block.lines.some((line) => isExactBaseLine(line)),
    );
    const single = exact.find(
      (block) =>
        block.lines.some(
          (line) =>
            line.keyword === "BaseType" &&
            (line.text.match(/"/g) ?? []).length === 2,
        ) &&
        exact.some(
          (filterBlock) =>
            filterBlock.type === block.type && filterBlock.key !== block.key,
        ),
    )!;
    const target = exact.find(
      (block) => block.type === single.type && block.key !== single.key,
    )!;
    const base = /"([^"]*)"/.exec(
      single.lines.find((line) => line.keyword === "BaseType")!.text,
    )![1];
    const { doc: out } = applyOverrides(doc, {
      tiers: {},
      moves: [{ baseType: base, from: single.key, to: target.key }],
    });
    expect(block(out, single.key).commented).toBe(true);
    expect(block(out, single.key).lines.every((line) => line.commented)).toBe(
      true,
    );
  });

  it("troca a cor do texto e remove o ícone do minimapa", () => {
    const key = blocksOf(doc).find(
      (block) =>
        !block.commented &&
        block.lines.some((line) => line.keyword === "MinimapIcon") &&
        block.lines.some((line) => line.keyword === "SetTextColor"),
    )!.key;
    const { doc: out } = applyOverrides(doc, {
      tiers: {
        [key]: {
          visuals: { textColor: { r: 1, g: 2, b: 3 }, minimapIcon: null },
        },
      },
      moves: [],
    });
    const lines = block(out, key).lines;
    expect(lines.some((line) => line.text === "SetTextColor 1 2 3")).toBe(true);
    expect(lines.some((line) => line.keyword === "MinimapIcon")).toBe(false);
    expect(lines.filter((line) => line.keyword === "SetTextColor").length).toBe(
      1,
    );
  });

  it("chave inexistente vira órfã, sem lançar erro", () => {
    const { orphans } = applyOverrides(doc, {
      tiers: { "nope|x|0": { visible: false } },
      moves: [{ baseType: "X", from: "nope|x|0", to: "nope|y|0" }],
    });
    expect(orphans).toContain("nope|x|0");
    expect(orphans).toContain("nope|y|0");
    expect(new Set(orphans).size).toBe(orphans.length);
  });

  it("base que não está no bloco de origem vira órfã", () => {
    const { orphans } = applyOverrides(doc, {
      tiers: {},
      moves: [
        { baseType: "Não Existe", from: "currency|e|0", to: "currency|b|0" },
      ],
    });
    expect(orphans.length).toBe(1);
  });

  it("não mexe na regra que recebe os itens novos nem entre tipos", () => {
    const moves = [
      {
        baseType: "Omen of Gambling",
        from: "currency->omen|c|0",
        to: "currency->omen|restex|0",
      },
      {
        baseType: "Regal Orb",
        from: "currency|d|0",
        to: "currency->omen|c|0",
      },
    ];
    const { doc: out, orphans } = applyOverrides(doc, { tiers: {}, moves });
    expect(orphans.length).toBe(2);
    expect(serializeFilter(out)).toBe(serializeFilter(doc));
  });

  it("não altera o documento de entrada", () => {
    const before = serializeFilter(doc);
    applyOverrides(doc, {
      tiers: { "currency|e|0": { visible: false, visuals: { fontSize: 20 } } },
      moves: [
        { baseType: "Regal Orb", from: "currency|d|0", to: "currency|b|0" },
      ],
    });
    expect(serializeFilter(doc)).toBe(before);
  });
});

describe("withBaseMove", () => {
  const move = (from: string, to: string) => ({ baseType: "Crown", from, to });

  it("a mesma base em outro tipo não perde o primeiro movimento", () => {
    const first = withBaseMove([], move("rare|b", "rare|a"), true);
    const both = withBaseMove(first, move("magic|b", "magic|a"), true);
    expect(both).toEqual([
      move("rare|b", "rare|a"),
      move("magic|b", "magic|a"),
    ]);
  });

  it("mover de novo troca o destino, e voltar à origem desfaz", () => {
    const first = withBaseMove([], move("b", "a"), true);
    expect(withBaseMove(first, move("a", "s"), false)).toEqual([
      move("b", "s"),
    ]);
    expect(withBaseMove(first, move("a", "b"), false)).toEqual([]);
  });

  it("leva junto a base que já era do tier", () => {
    const first = withBaseMove([], move("b", "a"), true);
    expect(withBaseMove(first, move("a", "s"), true)).toEqual([
      move("b", "s"),
      move("a", "s"),
    ]);
  });
});
