import type { Box, Size } from "./free-spot";

/** Distância entre o destaque e o cartão que o explica. */
const GAP_PX = 16;
const MARGIN_PX = 12;

const clamp = (value: number, max: number) =>
  Math.max(MARGIN_PX, Math.min(value, max - MARGIN_PX));

/**
 * Onde fica o cartão que explica um destaque: embaixo, em cima ou ao lado, no primeiro em que ele
 * cabe inteiro. Sem destaque, ou com um que ocupa a tela toda, no meio.
 */
export function placeCallout(
  target: Box | null,
  card: Size,
  screen: Size,
): { left: number; top: number } {
  const middle = {
    left: (screen.width - card.width) / 2,
    top: (screen.height - card.height) / 2,
  };

  if (!target) {
    return middle;
  }

  const alongX = clamp(
    (target.left + target.right - card.width) / 2,
    screen.width - card.width,
  );
  const alongY = clamp(
    (target.top + target.bottom - card.height) / 2,
    screen.height - card.height,
  );
  const need = GAP_PX + MARGIN_PX;
  const below = screen.height - target.bottom >= card.height + need && {
    left: alongX,
    top: target.bottom + GAP_PX,
  };
  const above = target.top >= card.height + need && {
    left: alongX,
    top: target.top - GAP_PX - card.height,
  };
  const right = screen.width - target.right >= card.width + need && {
    left: target.right + GAP_PX,
    top: alongY,
  };
  const left = target.left >= card.width + need && {
    left: target.left - GAP_PX - card.width,
    top: alongY,
  };
  return below || above || right || left || middle;
}
