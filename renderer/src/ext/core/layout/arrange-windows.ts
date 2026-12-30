import {
  freeSpot,
  GAP_PX,
  NARROW,
  overlaps,
  type Box,
  type Size,
  type Spot,
} from "./free-spot";
import { largestHole, splitArea } from "./split-area";

export interface LayoutWindow {
  /** Onde ela quer ficar, no tamanho dela. */
  wanted: Box;
  /** O jogador a deixou por cima de outra de propósito. */
  free: boolean;
}

/** O que já ocupa a tela e não sai do lugar. */
export interface Obstacle extends Box {
  /** Fica por cima das janelas (menu, aviso da build): o que cair atrás dele some. */
  covers?: boolean;
}

/** Fração da tela a partir da qual a janela é "grande" e pode virar coluna. */
const BIG_AREA = 0.15;
/** Janela alta tem rolagem própria: pode encolher em vez de não caber. */
const TALL = 0.35;
/** Encolhendo no próprio lugar, ela ainda mostra pelo menos isto. */
const MIN_IN_PLACE = 0.4;
/** Sem lugar para todas, as que sobram abrem em cascata, cada uma um pouco abaixo da outra. */
const CASCADE_PX = 32;

const width = (box: Box) => box.right - box.left;
const height = (box: Box) => box.bottom - box.top;

/** Passar um fio da borda não conta. */
const OUTSIDE_PX = 4;
const outside = (box: Box, screen: Size) =>
  box.left < -OUTSIDE_PX ||
  box.top < -OUTSIDE_PX ||
  box.right > screen.width + OUTSIDE_PX ||
  box.bottom > screen.height + OUTSIDE_PX;

/** O que a janela ocupa no lugar dado pelo ímã, ou no dela. */
export function occupied({ wanted }: LayoutWindow, spot: Spot | null): Box {
  if (!spot) {
    return wanted;
  }

  return {
    left: spot.left,
    top: spot.top,
    right: spot.left + Math.min(width(wanted), spot.maxWidth),
    bottom: spot.top + Math.min(height(wanted), spot.maxHeight),
  };
}

type Spots = (Spot | null)[];

/**
 * Um lugar para cada janela, na ordem em que vieram (`null` = o dela mesma). Primeiro tenta
 * não tirar ninguém do lugar; depois, mexer só na que chegou por último; se não couber, reencaixa todas, da maior para a menor; depois divide
 * o espaço em colunas. O que ainda sobrar abre em cascata, sempre à vista.
 */
export function arrangeWindows(
  windows: readonly LayoutWindow[],
  obstacles: readonly Obstacle[],
  screen: Size,
): Spots {
  const big = ({ wanted }: LayoutWindow) =>
    (width(wanted) * height(wanted)) / (screen.width * screen.height) >
    BIG_AREA;
  const shrinks = (one: LayoutWindow) =>
    big(one) || height(one.wanted) > screen.height * TALL;

  /** Encaixa uma por uma, na ordem dada, em volta do que já está ocupado. */
  const fit = (order: readonly number[], taken: readonly Box[]): Spots => {
    const spots: Spots = windows.map(() => null);
    const busy = [...taken];

    for (const i of order) {
      const one = windows[i];

      if (!one.free) {
        spots[i] = freeSpot(one.wanted, busy, screen, shrinks(one));
      }

      busy.push(occupied(one, spots[i]));
    }

    return spots;
  };
  /** As que continuam por cima de outra coisa ou passando da borda. */
  const stuck = (spots: Spots): number[] => {
    const boxes = windows.map((one, i) => occupied(one, spots[i]));
    return boxes.flatMap((box, i) =>
      !windows[i].free &&
      (outside(box, screen) ||
        obstacles.some((obstacle) => overlaps(box, obstacle)) ||
        // Entre duas janelas, a culpa é só da que chegou depois.
        boxes.some(
          (other, index) =>
            index < i && !windows[index].free && overlaps(box, other),
        ))
        ? [i]
        : [],
    );
  };

  /** Ninguém sai do lugar: a que tem rolagem só termina antes do que há embaixo dela. */
  const inPlace = (): Spots =>
    windows.map((one, i) => {
      const { wanted, free } = one;

      if (free || !shrinks(one)) {
        return null;
      }

      const below = [
        screen.height + GAP_PX,
        ...[
          ...obstacles,
          ...windows
            .filter((_, index) => index !== i)
            .map((window) => window.wanted),
        ]
          .filter(
            (obstacle) =>
              obstacle.top > wanted.top &&
              overlaps({ ...obstacle, top: wanted.top }, wanted),
          )
          .map((obstacle) => obstacle.top),
      ];
      const maxHeight = Math.min(...below) - GAP_PX - wanted.top;

      if (
        maxHeight >= height(wanted) ||
        maxHeight < height(wanted) * MIN_IN_PLACE
      ) {
        return null;
      }

      const { left, top } = wanted;
      return { left, top, maxWidth: screen.width - left, maxHeight };
    });

  const all = windows.map((_, i) => i);
  let best = inPlace();
  let left = stuck(best);
  const attempt = (spots: Spots) => {
    const now = stuck(spots);

    if (now.length < left.length) {
      [best, left] = [spots, now];
    }
  };

  if (left.length) {
    attempt(fit(all, obstacles));
  }

  if (left.length) {
    const area = (i: number) =>
      width(windows[i].wanted) * height(windows[i].wanted);
    attempt(
      fit(
        [...all].sort((left, right) => area(right) - area(left)),
        obstacles,
      ),
    );
  }

  // As que encolhem ficam para o fim, com o que sobrar.
  if (left.length) {
    attempt(
      fit(
        [...all].sort(
          (left, right) =>
            Number(shrinks(windows[left])) - Number(shrinks(windows[right])),
        ),
        obstacles,
      ),
    );
  }

  if (left.length) {
    const wide = all.filter((i) => !windows[i].free && big(windows[i]));
    const small = all.filter((i) => !wide.includes(i));
    const spots = fit(small, obstacles);
    const columns = splitArea(
      wide.map((i) => windows[i]),
      [...obstacles, ...small.map((i) => occupied(windows[i], spots[i]))],
      screen,
    );
    wide.forEach((i, index) => (spots[i] = columns[index]));
    attempt(spots);
  }

  if (left.length) {
    // Melhor por cima de outra janela do que atrás do menu.
    const covers = obstacles.filter((obstacle) => obstacle.covers);
    const visible = largestHole(covers, screen);

    if (visible) {
      left.forEach((i, index) => {
        const { wanted } = windows[i];
        const posX = Math.max(
          visible.left,
          Math.min(wanted.left, visible.right - width(wanted)),
        );
        const posY = Math.max(
          visible.top,
          Math.min(wanted.top, visible.bottom - height(wanted)),
        );
        const step = index * CASCADE_PX;
        best[i] = {
          left: posX + step,
          top: posY + step,
          maxWidth: visible.right - posX - step,
          maxHeight: visible.bottom - posY - step,
        };
      });
    }
  }

  return best;
}

/** A faixa do topo ocupa no máximo metade da altura livre… */
const BAND_MAX = 0.5;
/** …e cede até isto quando as outras não cabem embaixo. */
const BAND_MIN = 0.3;
/** Mais estreito que isto, a faixa não vale a pena: a janela segue as regras das outras. */
const BAND_MIN_WIDTH = 320;

/**
 * Faixa no topo do maior espaço livre, com a largura toda dele. `below` são as alturas das outras
 * janelas, que se empilham embaixo.
 */
export function topBand(
  obstacles: readonly Obstacle[],
  screen: Size,
  below: readonly number[],
): Spot | null {
  const area = largestHole(obstacles, screen);

  if (!area || width(area) < BAND_MIN_WIDTH) {
    return null;
  }

  const needed = below.reduce((sum, rowHeight) => sum + rowHeight + GAP_PX, 0);
  const share = 1 - needed / height(area);
  return {
    left: area.left,
    top: area.top,
    maxWidth: width(area),
    // Sem nada embaixo, a altura toda é dela.
    maxHeight: below.length
      ? height(area) * Math.max(BAND_MIN, Math.min(BAND_MAX, share))
      : height(area),
    fill: true,
  };
}

/**
 * O "Organizar janelas": empilha no maior espaço livre, da mais larga para a mais estreita. A que
 * não couber embaixo vai para o vão mais perto do topo; se nem assim der, vale `arrangeWindows`.
 * `order` é a ordem da pilha.
 */
export function stackByWidth(
  windows: readonly LayoutWindow[],
  obstacles: readonly Obstacle[],
  screen: Size,
): { order: number[]; spots: Spots } {
  const order = windows
    .map((_, i) => i)
    .sort(
      (left, right) =>
        width(windows[right].wanted) - width(windows[left].wanted) ||
        height(windows[right].wanted) - height(windows[left].wanted),
    );
  const fallback = () => ({
    order,
    spots: arrangeWindows(windows, obstacles, screen),
  });
  const area = largestHole(obstacles, screen);

  if (!area) {
    return fallback();
  }

  // Altura demais para o espaço: quem tem rolagem cede, na proporção da altura de cada uma.
  const tall = (i: number) => height(windows[i].wanted) > screen.height * TALL;
  const natural = order.reduce((sum, i) => sum + height(windows[i].wanted), 0);
  const excess =
    natural + GAP_PX * (order.length - 1) - (area.bottom - area.top);
  const elastic = order
    .filter(tall)
    .reduce((sum, i) => sum + height(windows[i].wanted), 0);
  const kept = elastic
    ? Math.max(MIN_IN_PLACE, Math.min(1, 1 - excess / elastic))
    : 1;

  const spots: Spots = windows.map(() => null);
  const busy: Box[] = [...obstacles];
  let top = area.top;

  for (const i of order) {
    const { wanted } = windows[i];
    // Faltando pouco para caber, ela estreita em vez de ficar por cima das outras.
    const narrowWidth = width(wanted) * NARROW;
    const keptHeight = height(wanted) * (tall(i) ? kept : 1);
    let spot: Spot | null = {
      left: area.left,
      top,
      maxWidth: area.right - area.left,
      // As outras podem crescer: aí o ímã arruma de novo.
      maxHeight: tall(i) ? keptHeight : area.bottom - top,
    };

    if (
      area.left + narrowWidth > area.right ||
      top + keptHeight > area.bottom + 0.5
    ) {
      const corner = {
        left: area.left,
        top: area.top,
        right: area.left + width(wanted),
        bottom: area.top + height(wanted),
      };
      spot = freeSpot(corner, busy, screen, tall(i));

      if (!spot) {
        return fallback();
      }
    } else {
      top += keptHeight + GAP_PX;
    }

    spots[i] = spot;
    busy.push(occupied(windows[i], spot));
  }

  return { order, spots };
}
