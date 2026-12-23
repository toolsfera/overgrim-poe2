// [ext] Encaixe ao mover widgets: bordas e centros dos outros, bordas da tela e grade.

/** Distância (px) em que um ponto é puxado para uma borda. */
export const SNAP_PX = 10;
/** Passo da grade quando não há borda por perto. */
export const GRID_PX = 8;

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SnapResult {
  x: number;
  y: number;
  /** Linha-guia a desenhar quando o ponto encaixou na borda de outro widget. */
  guideX?: number;
  guideY?: number;
}

/** Distância do ponto arrastado até as bordas da própria janela, em cada eixo. */
export interface OwnEdges {
  x: [number, number];
  y: [number, number];
}

const PART: Record<string, number> = { t: 0, l: 0, c: 0.5, b: 1, r: 1 };

export function ownEdges(
  pos: string,
  size: { width: number; height: number },
): OwnEdges {
  const edges = (side: string, length: number): [number, number] => [
    -PART[side] * length,
    (1 - PART[side]) * length,
  ];
  return { x: edges(pos[1], size.width), y: edges(pos[0], size.height) };
}

/**
 * Encaixa o ponto de âncora (canto, meio de borda ou centro do widget, em px da tela). Com
 * `own`, as duas bordas da janela também encaixam, não só o ponto arrastado.
 * Prioridade por eixo: borda/centro de outro widget, borda da tela, grade.
 */
export function snapPoint(
  point: { x: number; y: number },
  others: Rect[],
  screen: { width: number; height: number },
  own: OwnEdges = { x: [0, 0], y: [0, 0] },
): SnapResult {
  const xs = others.flatMap((r) => [r.left, r.right, (r.left + r.right) / 2]);
  const ys = others.flatMap((r) => [r.top, r.bottom, (r.top + r.bottom) / 2]);
  const x = snapAxis(point.x, xs, screen.width, own.x);
  const y = snapAxis(point.y, ys, screen.height, own.y);
  return { x: x.value, y: y.value, guideX: x.guide, guideY: y.guide };
}

function snapAxis(
  value: number,
  edges: number[],
  size: number,
  own: [number, number],
): { value: number; guide?: number } {
  const near = nearest(value, edges, own);
  if (near) return { value: near.value, guide: near.edge };
  const screenEdge = nearest(value, [0, size], own);
  if (screenEdge) return { value: screenEdge.value };
  const grid = Math.round(value / GRID_PX) * GRID_PX;
  return { value: Math.min(Math.max(grid, 0), size) };
}

/** A borda mais perto do ponto ou de um dos lados da janela, e onde o ponto fica encaixado. */
function nearest(
  value: number,
  candidates: number[],
  own: [number, number],
): { value: number; edge: number } | null {
  let best: { value: number; edge: number } | null = null;
  for (const edge of candidates)
    for (const offset of [0, ...own]) {
      const snapped = edge - offset;
      const d = Math.abs(snapped - value);
      if (d <= SNAP_PX && (!best || d < Math.abs(best.value - value)))
        best = { value: snapped, edge };
    }
  return best;
}
