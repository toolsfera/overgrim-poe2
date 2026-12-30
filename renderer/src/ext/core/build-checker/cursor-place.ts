/**
 * Onde o mouse estava quando o item foi copiado. O texto do item não diz se ele está equipado,
 * mas o painel do inventário tem lugar e tamanho fixos: em cima ficam as peças em uso, embaixo a
 * mochila, e o baú e as lojas ficam do outro lado da tela.
 */
export type ItemPlace =
  | { kind: "worn"; side: "left" | "right" | "middle" }
  /** Mochila, baú, loja: fora do personagem. */
  | { kind: "loose" };

/** Medidas em fração da altura da tela, tiradas de um print em 2560 x 1440. */
const PANEL_WIDTH = 986 / 1600;
const WORN_TOP = 0.08;
const WORN_BOTTOM = 0.525;
const BAG_TOP = 0.54;
/** Metade da coluna do meio (elmo, armadura, cinto). */
const MIDDLE = 0.053;
/** A arma do outro conjunto, no canto de cima do painel: não é a que está na mão. */
const OTHER_SET = 0.06;

export function itemPlace(
  cursor: { x: number; y: number },
  screen: { width: number; height: number },
): ItemPlace | undefined {
  const posX = (cursor.x - screen.width) / screen.height + PANEL_WIDTH;
  const posY = cursor.y / screen.height;

  if (posX < 0) {
    return cursor.x < screen.width / 2 ? { kind: "loose" } : undefined;
  }

  if (posY >= BAG_TOP) {
    return { kind: "loose" };
  }

  if (posY < WORN_TOP || posY > WORN_BOTTOM) {
    return undefined;
  }

  if (posX < OTHER_SET || posX > PANEL_WIDTH - OTHER_SET) {
    return undefined;
  }

  const offset = posX - PANEL_WIDTH / 2;
  return {
    kind: "worn",
    side: Math.abs(offset) <= MIDDLE ? "middle" : offset < 0 ? "left" : "right",
  };
}
