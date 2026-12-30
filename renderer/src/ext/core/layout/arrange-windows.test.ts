import { describe, expect, it } from "vitest";
import {
  arrangeWindows,
  occupied,
  stackByWidth,
  topBand,
  type LayoutWindow,
} from "./arrange-windows";
import { largestHole } from "./split-area";
import { overlaps, type Box } from "./free-spot";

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
const win = (left: number, top: number, width: number, height: number) => ({
  wanted: box(left, top, width, height),
  free: false,
});
const menu = { ...box(0, 0, 1086, 275), covers: true };
const strip = { ...box(1090, 0, 1466, 275), covers: true };
const dock = box(11, 281, 1792, 1073);
const obstacles = [menu, strip, dock];

const boxesOf = (windows: LayoutWindow[], around = obstacles) => {
  const spots = arrangeWindows(windows, around, screen);
  return windows.map((one, i) => occupied(one, spots[i]));
};
const clean = (boxes: Box[], around: Box[] = obstacles) =>
  boxes.every(
    (left, i) =>
      !around.some((box) => overlaps(left, box)) &&
      !boxes.some((box, index) => index > i && overlaps(left, box)),
  );

describe("arrangeWindows", () => {
  /** Busca de preço, sessão, botões do baú e "Campanha agora", como o usuário tinha na tela. */
  const user = (campaign: number) => [
    win(940, 0, 606, 240),
    win(1797, 291, 298, 176),
    win(1035, 0, 119, 95),
    win(1124, 0, 686, campaign),
  ];
  const heights = Array.from({ length: 24 }, (_, i) => 150 + i * 50);

  it.each(heights)("nada cobre nada com a campanha em %i px", (value) => {
    expect(clean(boxesOf(user(value)))).toBe(true);
    expect(clean(boxesOf(user(value).reverse()))).toBe(true);
  });

  it("organizar de novo não muda o que já está organizado", () => {
    for (const height of heights) {
      const first = boxesOf(user(height));
      const again = arrangeWindows(
        first.map((wanted) => ({ wanted, free: false })),
        obstacles,
        screen,
      );
      expect(again.every((spot) => spot === null)).toBe(true);
    }
  });

  it("sem lugar para todas, nenhuma fica atrás do menu nem fora da tela", () => {
    const many = Array.from({ length: 9 }, () => win(300, 0, 700, 420));

    for (const box of boxesOf(many)) {
      expect(overlaps(box, menu) || overlaps(box, strip)).toBe(false);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(screen.width);
      expect(box.bottom).toBeLessThanOrEqual(screen.height);
      expect(box.bottom - box.top).toBeGreaterThan(200);
    }
  });

  it("respeita a que o jogador soltou por cima de propósito", () => {
    const pinned = { wanted: box(100, 300, 400, 200), free: true };
    expect(arrangeWindows([pinned], obstacles, screen)).toEqual([null]);
  });
});

describe("stackByWidth", () => {
  const user = (campaign: number) => [
    win(940, 0, 606, 240),
    win(1797, 291, 298, 176),
    win(1035, 0, 119, 95),
    win(1124, 0, 686, campaign),
  ];

  it("empilha ao lado do painel, da mais larga para a mais estreita", () => {
    const windows = user(178);
    const { order, spots } = stackByWidth(windows, obstacles, screen);
    expect(order).toEqual([3, 0, 1, 2]);
    const stacked = order.map((i) => occupied(windows[i], spots[i]));
    expect(stacked.every((box) => box.left === stacked[0].left)).toBe(true);
    const tops = stacked.map((box) => box.top);
    expect(tops).toEqual([...tops].sort((left, right) => left - right));
    expect(clean(stacked)).toBe(true);
  });

  it("clicar de novo dá o mesmo resultado, com qualquer altura", () => {
    for (let value = 150; value <= 1300; value += 50) {
      const windows = user(value);
      const first = stackByWidth(windows, obstacles, screen);
      const boxes = windows.map((one, i) => occupied(one, first.spots[i]));
      expect(clean(boxes)).toBe(true);
      const moved = windows.map(({ wanted }, i) => ({
        wanted: box(
          boxes[i].left,
          boxes[i].top,
          wanted.right - wanted.left,
          wanted.bottom - wanted.top,
        ),
        free: false,
      }));
      const again = stackByWidth(moved, obstacles, screen);
      expect(again.order).toEqual(first.order);
      again.spots.forEach((spot, i) => {
        expect(spot?.top).toBeCloseTo(first.spots[i]!.top);
        expect(spot?.left).toBeCloseTo(first.spots[i]!.left);
      });
      // O ímã, que roda logo depois, concorda com a pilha.
      const spots = arrangeWindows(moved, obstacles, screen);
      moved.forEach((one, i) => {
        const now = occupied(one, spots[i]);
        expect(now.top).toBeCloseTo(boxes[i].top);
        expect(now.left).toBeCloseTo(boxes[i].left);
      });
    }
  });
});

it("janela que passa da borda da tela volta para dentro", () => {
  const [spot] = arrangeWindows([win(2200, 900, 450, 160)], obstacles, screen);
  expect(spot).toMatchObject({ left: 2560 - 450, top: 900 });
});

describe("topBand", () => {
  it("ocupa a largura toda do espaço livre e no máximo metade da altura", () => {
    const area = largestHole(obstacles, screen)!;
    expect(topBand(obstacles, screen, [])!.maxHeight).toBe(
      area.bottom - area.top,
    );
    const band = topBand(obstacles, screen, [100])!;
    expect(band).toMatchObject({ left: area.left, top: area.top, fill: true });
    expect(band.maxWidth).toBe(area.right - area.left);
    expect(band.maxHeight).toBeCloseTo((area.bottom - area.top) / 2);
  });

  it("cede altura para as outras caberem embaixo, até um limite", () => {
    const free = largestHole(obstacles, screen)!;
    const total = free.bottom - free.top;
    const some = topBand(obstacles, screen, [total * 0.6])!;
    expect(some.maxHeight).toBeLessThan(total * 0.41);
    const many = topBand(obstacles, screen, [total, total])!;
    expect(many.maxHeight).toBeCloseTo(total * 0.3);
  });

  it("as outras se empilham embaixo dela, sem cobrir nada", () => {
    const rest = [
      win(940, 0, 606, 240),
      win(1797, 291, 298, 176),
      win(1035, 0, 119, 95),
    ];
    const band = topBand(obstacles, screen, [240, 176, 95])!;
    const bandBox = {
      left: band.left,
      top: band.top,
      right: band.left + band.maxWidth,
      bottom: band.top + band.maxHeight,
      covers: true,
    };
    const { spots } = stackByWidth(rest, [...obstacles, bandBox], screen);
    const boxes = rest.map((one, i) => occupied(one, spots[i]));
    expect(clean(boxes)).toBe(true);

    for (const box of boxes) {
      expect(overlaps(box, bandBox)).toBe(false);
      expect(box.top).toBeGreaterThan(bandBox.bottom);
    }
  });

  it("sem largura útil, não vira faixa", () => {
    const wall = { left: 0, top: 0, right: screen.width - 200, bottom: 5000 };
    expect(topBand([wall], screen, [])).toBeNull();
  });
});

describe("janela um pouco mais larga que o espaço livre", () => {
  // A tela do dono: o bloco de notas tinha 742 px e sobravam 738 ao lado do painel.
  const around = [
    { ...box(0, 0, 1256, 402), covers: true },
    box(0, 408, 1792, 936),
    { ...box(1798, 0, 738, 706), covers: true },
  ];
  const inner = { width: 2536, height: 1416 };
  const notes = win(46, 410, 742, 298);

  it("estreita e vai para o espaço livre, em vez de ficar por cima", () => {
    const { spots } = stackByWidth([notes], around, inner);
    const placed = occupied(notes, spots[0]);
    expect(clean([placed], around)).toBe(true);
    expect(placed).toEqual(box(1798, 712, 738, 298));
    const later = arrangeWindows(
      [{ ...notes, wanted: box(1798, 712, 742, 298) }],
      around,
      inner,
    );
    expect(
      occupied({ ...notes, wanted: box(1798, 712, 742, 298) }, later[0]).left,
    ).toBe(1798);
  });

  it("faltando muito, não esmaga a janela", () => {
    const wide = win(46, 410, 1100, 298);
    const { spots } = stackByWidth([wide], around, inner);
    expect(spots[0]?.maxWidth ?? 1100).toBeGreaterThanOrEqual(1100 * 0.85);
  });
});
