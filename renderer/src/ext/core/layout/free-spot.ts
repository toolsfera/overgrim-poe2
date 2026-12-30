/** Retângulo na tela, em px. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Onde a janela fica e até onde ela pode crescer sem cobrir outra. */
export interface Spot {
  left: number;
  top: number;
  maxWidth: number;
  maxHeight: number;
  /** Ocupa a largura toda, em vez de só não passar dela. */
  fill?: boolean;
}

/** Vão entre janelas encaixadas. */
export const GAP_PX = 6;
/** Encostar ou passar um fio da outra não conta como cobrir. */
const TOUCH_PX = 4;
/** Um vão que não mostra nem isto da janela não serve: ela fica onde estava. */
export const MIN_SHARE = 0.55;
/** A janela que não rola pode estreitar até isto; a altura dela tem de caber inteira. */
export const NARROW = 0.85;

export function overlaps(left: Box, right: Box): boolean {
  return (
    Math.min(left.right, right.right) - Math.max(left.left, right.left) >
      TOUCH_PX &&
    Math.min(left.bottom, right.bottom) - Math.max(left.top, right.top) >
      TOUCH_PX
  );
}

/** Todo começo com todo fim: as faixas que um vão pode ocupar numa direção. */
export const pairs = (
  starts: readonly number[],
  ends: readonly number[],
): [number, number][] =>
  starts.flatMap((start) => ends.map((end): [number, number] => [start, end]));

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

/**
 * O "ímã" entre janelas: o vão livre em que a janela mais aparece e, entre os que a mostram
 * inteira, o mais perto de onde ela queria ficar. `null` quando ela não cobre nada onde está ou
 * quando nenhum vão presta.
 */
export function freeSpot(
  wanted: Box,
  others: readonly Box[],
  screen: Size,
  /** A janela tem rolagem própria: pode perder altura também. */
  scrolls = true,
): Spot | null {
  const minShare = scrolls ? MIN_SHARE : NARROW;
  const width = wanted.right - wanted.left;
  const height = wanted.bottom - wanted.top;
  const onScreen =
    wanted.left >= -TOUCH_PX &&
    wanted.top >= -TOUCH_PX &&
    wanted.right <= screen.width + TOUCH_PX &&
    wanted.bottom <= screen.height + TOUCH_PX;

  if (onScreen && !others.some((other) => overlaps(wanted, other))) {
    return null;
  }

  // Todo vão máximo começa numa borda (de janela ou da tela) e termina em outra.
  const lines = (from: number[], to: number[], end: number) => ({
    starts: [...new Set([0, ...from])].filter(
      (value) => value >= 0 && value < end,
    ),
    ends: [...new Set([end, ...to])].filter(
      (value) => value > 0 && value <= end,
    ),
  });
  const columns = lines(
    others.map((other) => other.right + GAP_PX),
    others.map((other) => other.left - GAP_PX),
    screen.width,
  );
  const rows = lines(
    others.map((box) => box.bottom + GAP_PX),
    others.map((box) => box.top - GAP_PX),
    screen.height,
  );

  let best: { spot: Spot; share: number; distance: number } | null = null;

  for (const [left, right] of pairs(columns.starts, columns.ends)) {
    const shownWidth = Math.min(width, right - left);

    if (shownWidth < width * minShare) {
      continue;
    }

    for (const [top, bottom] of pairs(rows.starts, rows.ends)) {
      const shownHeight = Math.min(height, bottom - top);
      const share = (shownWidth * shownHeight) / (width * height);

      if (shownHeight <= 0 || share < minShare) {
        continue;
      }

      if (!scrolls && shownHeight < height) {
        continue;
      }

      if (best && share < best.share - 0.01) {
        continue;
      }

      const hole = { left, right, top, bottom };

      if (others.some((box) => overlaps(hole, box))) {
        continue;
      }

      const spotLeft = clamp(wanted.left, left, right - shownWidth);
      const spotTop = clamp(wanted.top, top, bottom - shownHeight);
      const distance = Math.hypot(spotLeft - wanted.left, spotTop - wanted.top);

      if (
        best &&
        share <= best.share + 0.01 &&
        distance >= best.distance - 0.5
      ) {
        continue;
      }

      best = {
        share,
        distance,
        spot: {
          left: spotLeft,
          top: spotTop,
          maxWidth: right - spotLeft,
          maxHeight: bottom - spotTop,
        },
      };
    }
  }

  return best?.spot ?? null;
}
