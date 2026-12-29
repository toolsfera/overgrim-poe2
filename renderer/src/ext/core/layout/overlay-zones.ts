import type { Box } from "./free-spot";

/** Folga entre as zonas do overlay, em px. */
const BELOW_MENU = 6;
const ABOVE_DECIDER = 12;
const BESIDE_SIDE = 8;

/**
 * Até onde o topo está ocupado (menu e aviso da etapa); 0 = livre. O que está na metade de baixo da tela
 * não empurra ninguém. Com `span`, só conta o que está na mesma coluna.
 */
export function occupiedTop(
  boxes: ReadonlyArray<Box | null | undefined>,
  screenHeight: number,
  span?: Pick<Box, "left" | "right">,
): number {
  const inTheWay = boxes.filter(
    (box): box is Box =>
      !!box &&
      box.top < screenHeight / 2 &&
      (!span || (box.left < span.right && box.right > span.left)),
  );
  return Math.max(0, ...inTheWay.map((box) => box.bottom));
}

/** Onde uma zona começa, abaixo do que ocupa o topo. */
export function zoneTop(occupied: number, edge: number): number {
  return occupied ? Math.ceil(occupied) + BELOW_MENU : edge;
}

/** Quanto uma zona deixa livre embaixo, para a barra inferior. */
export function zoneBottom(deciderHeight: number, edge: number): number {
  return edge + (deciderHeight ? deciderHeight + ABOVE_DECIDER : 0);
}

/** Quanto o painel deixa livre ao lado, para a coluna lateral. */
export function sideReserve(sideWidth: number): number {
  return sideWidth ? sideWidth + BESIDE_SIDE : 0;
}
