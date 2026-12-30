import {
  GAP_PX,
  overlaps,
  pairs,
  type Box,
  type Size,
  type Spot,
} from "./free-spot";

/** Coluna mais estreita que isto da janela não dá para ler: melhor dividir a coluna com outra. */
const MIN_WIDTH_SHARE = 0.4;
const MIN_WIDTH_PX = 420;

/** O maior retângulo da tela sem nada em cima. */
export function largestHole(others: readonly Box[], screen: Size): Box | null {
  const lefts = [0, ...others.map((other) => other.right + GAP_PX)];
  const rights = [screen.width, ...others.map((other) => other.left - GAP_PX)];
  const tops = [0, ...others.map((other) => other.bottom + GAP_PX)];
  const bottoms = [screen.height, ...others.map((other) => other.top - GAP_PX)];
  let best: Box | null = null;
  let bestArea = 0;

  for (const [left, right] of pairs(lefts, rights)) {
    for (const [top, bottom] of pairs(tops, bottoms)) {
      if (left < 0 || top < 0 || right <= left || bottom <= top) {
        continue;
      }

      if (right > screen.width || bottom > screen.height) {
        continue;
      }

      const area = (right - left) * (bottom - top);
      const hole = { left, right, top, bottom };

      if (area <= bestArea || others.some((other) => overlaps(hole, other))) {
        continue;
      }

      best = hole;
      bestArea = area;
    }
  }

  return best;
}

export interface WideWindow {
  /** Onde ela queria ficar, no tamanho dela. */
  wanted: Box;
}

/**
 * Janelas grandes que não cabem juntas: divide o espaço livre em colunas, na ordem em que elas já
 * estavam da esquerda para a direita e na proporção da largura de cada uma. Quando as colunas
 * ficariam estreitas demais, as que chegaram por último dividem a última coluna.
 */
export function splitArea(
  windows: readonly WideWindow[],
  others: readonly Box[],
  screen: Size,
): (Spot | null)[] {
  const area = largestHole(others, screen);

  if (!area || !windows.length) {
    return windows.map(() => null);
  }

  const widthOf = (window: WideWindow) =>
    window.wanted.right - window.wanted.left;
  const total = area.right - area.left;

  let count = windows.length;
  let shares: number[] = [];

  for (; count > 0; count--) {
    const wanted = windows.slice(0, count).map(widthOf);
    const room = total - GAP_PX * (count - 1);
    const scale =
      room / wanted.reduce((sum, wantedWidth) => sum + wantedWidth, 0);

    if (
      scale >= MIN_WIDTH_SHARE &&
      wanted.every(
        (wantedWidth) =>
          Math.min(wantedWidth, wantedWidth * scale) >=
          Math.min(wantedWidth, MIN_WIDTH_PX),
      )
    ) {
      shares = wanted.map((wantedWidth) => wantedWidth * scale);
      break;
    }
  }

  if (!count) {
    return windows.map(() => null);
  }

  const order = shares
    .map((_, i) => i)
    .sort(
      (left, right) =>
        windows[left].wanted.left - windows[right].wanted.left || left - right,
    );
  const cells: Spot[] = [];
  let left = area.left;

  for (const i of order) {
    cells[i] = {
      left,
      top: area.top,
      maxWidth: shares[i],
      maxHeight: area.bottom - area.top,
    };
    left += shares[i] + GAP_PX;
  }

  return windows.map((_, i) => cells[Math.min(i, count - 1)]);
}
