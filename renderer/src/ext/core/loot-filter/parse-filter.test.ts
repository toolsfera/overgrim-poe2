import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { blocksOf, parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";

const soft = readPublicFile("ext-data/loot-filter/default.filter");

describe("parseFilter", () => {
  it.each([
    ["default.filter", soft],
    ["3-STRICT", readFixture("loot-filter/3-STRICT.filter")],
    [
      "6-UBER-PLUS-STRICT",
      readFixture("loot-filter/6-UBER-PLUS-STRICT.filter"),
    ],
    ["vaal-0-SOFT", readFixture("loot-filter/vaal-0-SOFT.filter")],
  ])("volta ao mesmo texto no serialize (%s)", (_, text) => {
    expect(serializeFilter(parseFilter(text))).toBe(text);
  });

  it("preserva CRLF", () => {
    const crlf = soft.replace(/\n/g, "\r\n");
    expect(serializeFilter(parseFilter(crlf))).toBe(crlf);
  });

  it("lê marcador, tipo, tier, seção e chave", () => {
    const blocks = blocksOf(parseFilter(soft));
    expect(blocks).toHaveLength(547);
    const divine = blocks.find(
      (block) => block.type === "currency" && block.tier === "s",
    );
    expect(divine).toMatchObject({
      key: "currency|s|0",
      section: "2600",
      action: "Show",
      commented: false,
    });
    expect(
      divine?.lines.some((line) => line.text.includes('"Divine Orb"')),
    ).toBe(true);
    const gold = blocks.find((block) => block.key === "gold|stack3|0");
    expect(gold?.marker).toEqual({ kind: "D", level: 7 });
    expect(gold?.lines[0]).toEqual({
      commented: false,
      keyword: "StackSize",
      text: "StackSize >= 5000",
    });
  });

  it("dá chaves únicas", () => {
    const keys = blocksOf(parseFilter(soft)).map((block) => block.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
