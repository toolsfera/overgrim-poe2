import { readPublicFile } from "../../test-support/fixtures";
import { parseFilter } from "./parse-filter";
import { applyStrictness } from "./strictness";
import {
  CAMPAIGN_STRICT_FROM,
  simulateStrictnessExamples,
} from "./strictness-examples";
import type { StrictnessLevel } from "./types";

it("mostra uma diferença de visibilidade a cada nível no filtro embutido", () => {
  const source = parseFilter(
    readPublicFile("ext-data/loot-filter/default.filter"),
  );
  const levels: StrictnessLevel[] = [0, 1, 2, 3, 4, 5, 6];
  const visibleCounts = levels.map((level) => {
    const examples = simulateStrictnessExamples(applyStrictness(source, level));
    expect(examples.flatMap((item) => item.unevaluated)).toEqual([]);
    return examples.filter((item) => item.action !== "Hide").length;
  });
  expect(visibleCounts).toEqual([8, 7, 6, 5, 4, 3, 2]);
});

it("na campanha o pergaminho e a luva comum só somem a partir do Muito rigoroso", () => {
  const source = parseFilter(
    readPublicFile("ext-data/loot-filter/default.filter"),
  );

  for (const level of [0, 1, 2, 3, 4, 5, 6] as StrictnessLevel[]) {
    const [gloves, scroll] = simulateStrictnessExamples(
      applyStrictness(source, level),
      34,
    );
    const hidden = level >= CAMPAIGN_STRICT_FROM;
    expect([gloves.action === "Hide", scroll.action === "Hide"]).toEqual([
      hidden,
      hidden,
    ]);
  }
});
