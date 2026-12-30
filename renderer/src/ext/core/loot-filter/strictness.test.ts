import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import { applyStrictness } from "./strictness";
import { STRICTNESS_NAMES, type StrictnessLevel } from "./types";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

function firstDiff(left: string, right: string): string | null {
  const list = left.split("\n");
  const lineList = right.split("\n");

  for (let i = 0; i < Math.max(list.length, lineList.length); i++) {
    if (list[i] !== lineList[i]) {
      return `linha ${i + 1}:\n  gerado:    ${list[i]}\n  publicado: ${lineList[i]}`;
    }
  }

  return null;
}

describe("applyStrictness", () => {
  it("nível 0 devolve o SOFT intacto", () => {
    expect(serializeFilter(applyStrictness(soft, 0))).toBe(
      readPublicFile("ext-data/loot-filter/default.filter"),
    );
  });

  it.each([1, 2, 3, 4, 5, 6] as StrictnessLevel[])(
    "reproduz o arquivo publicado do nível %i",
    (level) => {
      const published = readFixture(
        `loot-filter/${STRICTNESS_NAMES[level]}.filter`,
      );
      const generated = serializeFilter(applyStrictness(soft, level));
      expect(firstDiff(generated, published)).toBeNull();
    },
  );
});
