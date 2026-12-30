import { expect, it } from "vitest";
import { freeSpot, GAP_PX, overlaps, type Box } from "./free-spot";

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
const menu = box(0, 0, 1100, 282);
const strip = box(1104, 0, 1452, 282);
const dock = box(10, 290, 1640, 1070);

it("não mexe na janela que não cobre nada", () => {
  expect(freeSpot(box(1800, 400, 300, 200), [menu, dock], screen)).toBeNull();
  // Encostada também está livre.
  expect(freeSpot(box(1100, 0, 300, 200), [menu], screen)).toBeNull();
});

it("a busca de baú sai de cima do menu e vai para o vão ao lado do painel", () => {
  const spot = freeSpot(box(940, 0, 400, 240), [menu, strip, dock], screen);
  expect(spot).toMatchObject({
    left: dock.right + GAP_PX,
    top: strip.bottom + GAP_PX,
  });
});

it("fica no vão mais perto de onde ela estava", () => {
  const small = box(300, 100, 200, 100);
  expect(freeSpot(box(320, 180, 150, 80), [small], screen)).toMatchObject({
    left: 320,
    top: small.bottom + GAP_PX,
  });
});

it("encolhe a janela grande para caber no que sobrou", () => {
  const spot = freeSpot(box(600, 300, 1300, 900), [menu, dock], screen)!;
  expect(spot.left).toBe(dock.right + GAP_PX);
  expect(spot.maxWidth).toBe(screen.width - spot.left);
});

it("sem vão que preste, deixa onde está", () => {
  const full = box(0, 0, 2500, 1400);
  expect(freeSpot(box(500, 500, 800, 600), [full], screen)).toBeNull();
});

it("o lugar escolhido nunca cobre outra janela", () => {
  const others = [menu, dock, box(1700, 300, 500, 400)];
  const spot = freeSpot(box(1650, 350, 700, 500), others, screen)!;
  const placed = box(
    spot.left,
    spot.top,
    Math.min(700, spot.maxWidth),
    Math.min(500, spot.maxHeight),
  );
  expect(others.some((other) => overlaps(placed, other))).toBe(false);
});
