import { expect, it } from "vitest";
import { GAP_PX, type Box } from "./free-spot";
import { largestHole, splitArea } from "./split-area";

const screen = { width: 2560, height: 1440 };
const box = (
  left: number,
  top: number,
  width: number,
  height: number,
): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const menu = box(0, 0, 1000, 160);

it("acha o maior espaço livre", () => {
  expect(largestHole([menu], screen)).toEqual(
    box(0, 160 + GAP_PX, 2560, 1440 - 160 - GAP_PX),
  );
  expect(largestHole([box(0, 0, 2560, 1440)], screen)).toBeNull();
});

it("põe duas janelas grandes lado a lado, sem passar da tela", () => {
  const [gems, omens] = splitArea(
    [
      { wanted: box(256, 216, 1956, 1224) },
      { wanted: box(256, 216, 1428, 1224) },
    ],
    [menu],
    screen,
  );
  expect(gems!.left).toBe(0);
  expect(omens!.left).toBeCloseTo(gems!.maxWidth + GAP_PX);
  expect(omens!.left + omens!.maxWidth).toBeCloseTo(2560);
  expect(gems!.top).toBe(160 + GAP_PX);
});

it("sem largura para todas, as últimas dividem a coluna", () => {
  const dock = box(860, 160, 1700, 1280);
  const spots = splitArea(
    [
      { wanted: box(256, 216, 1956, 1200) },
      { wanted: box(256, 216, 1428, 1200) },
    ],
    [menu, dock],
    screen,
  );
  expect(spots[0]).toEqual(spots[1]);
  expect(spots[0]!.maxWidth).toBe(860 - GAP_PX);
});
