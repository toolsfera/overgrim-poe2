/** O menu do overlay (as janelas do EE2 marcam o tipo no elemento). */
export const MENU_SELECTOR = '[data-wm-type="menu"]';
export const XP_SELECTOR = '[data-wm-type="experience-tracker"]';

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Strip {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Folga até o menu, em px. */
const GAP = 4;
/** Faixa mais estreita que isto não serve: vai para baixo do menu. */
const MIN_WIDTH = 380;
const MIN_HEIGHT = 200;

/**
 * A faixa livre ao lado do menu, da altura dele, até a borda da tela. Com o menu do lado
 * direito ela fica à esquerda; sem espaço dos lados, embaixo dele.
 */
export function stripBesideMenu(
  menu: Box | null,
  screen: { width: number; height: number },
  /** Respiro até a borda da tela. */
  edge = GAP,
): Strip {
  // Menu ainda não medido (overlay nunca aberto): onde ele costuma terminar.
  const box = menu ?? {
    left: 0,
    right: screen.width * 0.43,
    top: 0,
    bottom: screen.height * 0.19,
  };
  const height = Math.max(MIN_HEIGHT, box.bottom - box.top);
  const top = Math.max(0, Math.min(box.top, screen.height - height));
  const right = screen.width - box.right - GAP - edge;
  const left = box.left - GAP - edge;

  if (Math.max(right, left) < MIN_WIDTH) {
    const below = box.bottom + GAP;
    return {
      left: edge,
      top:
        below + height <= screen.height
          ? below
          : Math.max(0, box.top - GAP - height),
      width: screen.width - 2 * edge,
      height,
    };
  }

  return right >= left
    ? { left: box.right + GAP, top, width: right, height }
    : { left: edge, top, width: left, height };
}
