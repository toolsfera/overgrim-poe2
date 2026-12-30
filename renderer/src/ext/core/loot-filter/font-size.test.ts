import { readPublicFile } from "../../test-support/fixtures";
import { applyUniformFontSize, UNIFORM_FONT } from "./font-size";
import { parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import type { FilterBlock } from "./types";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

function sizes(text: string): number[] {
  return [...text.matchAll(/SetFontSize (\d+)/g)].map((match) =>
    Number(match[1]),
  );
}

describe("applyUniformFontSize", () => {
  const out = serializeFilter(applyUniformFontSize(soft));

  it("deixa só 28 e 36", () => {
    expect(new Set(sizes(out))).toEqual(
      new Set([UNIFORM_FONT.normal, UNIFORM_FONT.top]),
    );
  });

  it("os blocos de 45 do NeverSink viram 36, o resto 28", () => {
    const before = sizes(serializeFilter(soft));
    const after = sizes(out);
    expect(after).toHaveLength(before.length);
    before.forEach((size, i) => {
      expect(after[i]).toBe(size >= 45 ? 36 : 28);
    });
  });

  it("não muda nenhuma outra linha", () => {
    const strip = (t: string) =>
      t.split("\n").filter((line) => !line.includes("SetFontSize"));
    expect(strip(out)).toEqual(strip(serializeFilter(soft)));
  });

  it("únicos T1 ficam em 36", () => {
    const block = applyUniformFontSize(soft).items.find(
      (i): i is FilterBlock =>
        i.kind === "block" && i.type === "uniques" && i.tier === "t1",
    );
    expect(
      block?.lines.find((line) => line.keyword === "SetFontSize")?.text,
    ).toBe("SetFontSize 36");
  });
});
