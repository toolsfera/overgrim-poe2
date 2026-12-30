/** Arrastar uma janela inteira: do lugar onde ela foi solta ao ponto em que fica presa. */

interface Size {
  width: number;
  height: number;
}
/** Canto superior esquerdo, em px da tela. */
interface Point {
  x: number;
  y: number;
}
interface Anchor {
  /** t/c/b e l/c/r. */
  pos: string;
  /** Em % da tela. */
  x: number;
  y: number;
}

const PART: Record<string, number> = { t: 0, l: 0, c: 0.5, b: 1, r: 1 };
/** Folga para o arredondamento em % não apertar a janela contra a borda. */
const ROOM_PX = 1;
const clamp = (value: number, max: number) =>
  Math.min(Math.max(value, 0), Math.max(0, max));

/** O canto da janela arrastada, sem deixá-la sair da tela. */
export function keepInside(corner: Point, own: Size, screen: Size): Point {
  return {
    x: clamp(corner.x, screen.width - own.width - ROOM_PX),
    y: clamp(corner.y, screen.height - own.height - ROOM_PX),
  };
}

/** O ponto `pos` da janela com o canto em `corner`, em px. */
export function anchorPoint(pos: string, corner: Point, own: Size): Point {
  return {
    x: corner.x + PART[pos[1]] * own.width,
    y: corner.y + PART[pos[0]] * own.height,
  };
}

/**
 * Entre os pontos que a janela aceita, o do lado da tela mais perto: encostada embaixo, ela se
 * prende embaixo e cresce para cima.
 */
export function anchorFor(
  corner: Point,
  own: Size,
  screen: Size,
  allowed: readonly string[],
): Anchor {
  const ratio = (position: number, free: number) =>
    free > ROOM_PX ? clamp(position / free, 1) : 0;
  const posX = ratio(corner.x, screen.width - own.width);
  const posY = ratio(corner.y, screen.height - own.height);
  const distance = (pos: string) =>
    Math.hypot(PART[pos[1]] - posX, PART[pos[0]] - posY);
  const pos = [...allowed].sort(
    (left, right) => distance(left) - distance(right),
  )[0];
  const point = anchorPoint(pos, corner, own);
  return {
    pos,
    x: (point.x / screen.width) * 100,
    y: (point.y / screen.height) * 100,
  };
}
