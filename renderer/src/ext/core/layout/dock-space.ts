import { GAP_PX, type Box, type Size } from "./free-spot";

/** Diferença de arredondamento entre a posição salva (em %) e o tamanho em px. */
const ROUNDING_PX = 8;
/** Janela que termina até esta parte da tela fica na fileira do menu, em cima do painel. */
export const TOP_ROW = 0.25;
/** A faixa (Campanha agora) empurra o painel para baixo até no máximo esta parte da tela. */
const BAND_LIMIT = 0.3;
/** Folga da faixa: sem ela, o conteúdo que cresce não teria como mostrar que cresceu. */
const BAND_SLACK_PX = 8;

export interface DockSpaceInput {
  side: "left" | "right";
  /** A tela sem o respiro das bordas. */
  screen: Size;
  /** Largura que a aba mais larga pede: o painel não fica menor que isto. */
  minWidth: number;
  /** Borda de baixo do menu; 0 quando ele não está no caminho. */
  menuBottom: number;
  /** As janelas soltas à vista, onde querem ficar. */
  windows: readonly Box[];
  /** Altura da janela em faixa; 0 sem ela. */
  band: number;
}

/** A janela cabe na fileira do menu, acima do painel. */
export const inTopRow = (box: Box, screen: Size) =>
  box.bottom <= screen.height * TOP_ROW + ROUNDING_PX;

/** Largura que as janelas pedem empilhadas, abrindo outra coluna quando a altura acaba. */
function columnsWidth(windows: readonly Box[], height: number): number {
  const sizes = windows
    .map((box) => ({
      width: box.right - box.left,
      height: box.bottom - box.top,
    }))
    .sort((left, right) => right.width - left.width);
  let total = 0;
  let used = Infinity;

  for (const size of sizes) {
    if (used + size.height > height) {
      total += size.width + GAP_PX;
      used = 0;
    }

    used += size.height + GAP_PX;
  }

  return total;
}

/**
 * O painel de abas na largura toda da tela. O que é baixo fica na fileira do menu e o painel
 * começa embaixo; para as outras janelas soltas sobra uma coluna no canto oposto, só da largura
 * que elas pedem (o ímã encosta cada uma na borda).
 */
export function dockSpace(input: DockSpaceInput): {
  left: number;
  width: number;
  top: number;
} {
  const { side, screen, windows, band, menuBottom } = input;
  const above = windows.filter((box) => inTopRow(box, screen));
  const beside = windows.filter((box) => !inTopRow(box, screen));
  const column = columnsWidth(beside, screen.height - menuBottom - band);
  const width = Math.min(
    screen.width,
    Math.max(input.minWidth, screen.width - column),
  );

  // Com uma coluna livre ao lado, a faixa vai para o topo dela.
  const bandBottom =
    band && !beside.length
      ? Math.min(band + BAND_SLACK_PX, screen.height * BAND_LIMIT)
      : 0;
  const bottom = Math.max(
    menuBottom,
    bandBottom,
    ...above.map((box) => box.bottom),
  );
  return {
    left: side === "left" ? 0 : screen.width - width,
    width,
    top: bottom ? bottom + GAP_PX : 0,
  };
}

/** Menos que isto não dá uma faixa que preste ao lado das outras janelas. */
const MIN_BAND_WIDTH = 480;

/**
 * As janelas soltas na fileira do menu, empilhadas a partir do canto oposto a ele, para o painel
 * ficar com a largura toda. `null` quando alguma é alta demais ou não cabem todas.
 */
export function topRow(
  windows: readonly Size[],
  /** Espaço ao lado do menu. */
  area: { left: number; right: number },
  /** Em que ponta da fileira o menu está. */
  menuSide: "left" | "right",
  screen: Size,
  withBand: boolean,
): { left: number; top: number }[] | null {
  const limit = screen.height * TOP_ROW;

  if (windows.some((one) => one.height > limit)) {
    return null;
  }

  const spots: { left: number; top: number }[] = windows.map(() => ({
    left: 0,
    top: 0,
  }));
  const order = windows
    .map((_, i) => i)
    .sort((left, right) => windows[right].width - windows[left].width);
  let used = 0;
  let columnWidth = 0;
  let top = 0;

  for (const i of order) {
    const { width, height } = windows[i];

    if (columnWidth && top + height > limit) {
      used += columnWidth + GAP_PX;
      columnWidth = 0;
      top = 0;
    }

    columnWidth ||= width;
    spots[i] = {
      left:
        menuSide === "left"
          ? area.right - used - columnWidth
          : area.left + used + columnWidth - width,
      top,
    };
    top += height + GAP_PX;
  }

  const total = used + columnWidth;
  const free = area.right - area.left - total;
  return free < (withBand ? MIN_BAND_WIDTH : 0) ? null : spots;
}
