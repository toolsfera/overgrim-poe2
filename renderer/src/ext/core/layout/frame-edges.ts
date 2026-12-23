import type { Box, Size } from "./free-spot";

export type FrameEdges = Record<"top" | "right" | "bottom" | "left", boolean>;

/** Folga além do respiro das bordas para o lado ainda contar como encostado. */
const TOUCH_PX = 12;

/**
 * Lados da janela que encostam na borda do monitor. Só eles levam o ornamento do meio; os cantos
 * ficam em todas as janelas.
 */
export function screenEdges(box: Box, screen: Size, padding: number) {
  const reach = padding + TOUCH_PX;
  return {
    top: box.top <= reach,
    left: box.left <= reach,
    right: box.right >= screen.width - reach,
    bottom: box.bottom >= screen.height - reach,
  } satisfies FrameEdges;
}
