/**
 * [ext] Canto superior esquerdo de um widget de tamanho fixo, a partir do ponto em que ele
 * está preso (`pos`: t/c/b e l/c/r; x e y em % da tela), sem passar da borda.
 */
export function fitOnScreen(
  anchor: { pos: string; x: number; y: number },
  size: { width: number; height: number },
  screen: { width: number; height: number },
  /** Respiro até a borda da tela, em px. */
  edge = 0,
): { x: number; y: number } {
  const part: Record<string, number> = { t: 0, l: 0, c: 0.5, b: 1, r: 1 };
  const place = (percent: number, side: string, own: number, total: number) =>
    Math.max(
      edge,
      Math.min((percent / 100) * total - part[side] * own, total - own - edge),
    );
  return {
    x: place(anchor.x, anchor.pos[1], size.width, screen.width),
    y: place(anchor.y, anchor.pos[0], size.height, screen.height),
  };
}
