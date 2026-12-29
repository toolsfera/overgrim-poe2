import { expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import { CUSTOM_SOUND_FILES } from "./custom-sounds";
import { blocksOf, parseFilter } from "./parse-filter";
import { soundBoard } from "./sound-board";
import { applyStrictness } from "./strictness";
import { blockVisuals } from "./visuals";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

it("cada som aparece uma vez, com todas as regras à vista que o tocam", () => {
  const doc = applyStrictness(soft, 2);
  const board = soundBoard(doc);
  expect(new Set(board.map((s) => s.file)).size).toBe(board.length);
  expect(board.every((s) => CUSTOM_SOUND_FILES.includes(s.file))).toBe(true);
  expect(board[0].file).toBe("top-currency.mp3");
  const loud = blocksOf(doc).filter(
    (b) => !b.commented && b.action !== "Hide" && blockVisuals(b).sound,
  );
  expect(board.reduce((n, s) => n + s.tiers.length, 0)).toBe(loud.length);
});
