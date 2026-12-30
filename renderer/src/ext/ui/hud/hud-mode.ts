import { ref } from "vue";

/**
 * O overlay está aberto mostrando só o que fica fixo no jogo, para arrumar essa tela. Fechar o
 * overlay volta para as janelas.
 */
export const onlyFixed = ref(false);

/** Modo de mover: tudo que está à vista ganha contorno e se arrasta por qualquer ponto. */
export const movingHud = ref(false);

/** Ordem do que fica no jogo só para ler: por trás do painel de abas (0) e de toda janela. */
export const BEHIND = -1;

interface HudWidget {
  wmWants: "show" | "hide";
  wmFlags: readonly string[];
  wmZorder: number | "exclusive" | null;
}

/** Continua na tela com o overlay fechado. As janelas que abrem por tecla própria não contam. */
export function staysInGame(widget: HudWidget): boolean {
  return (
    widget.wmWants === "show" &&
    widget.wmZorder !== "exclusive" &&
    !widget.wmFlags.includes("invisible-on-blur") &&
    !widget.wmFlags.includes("hide-on-blur")
  );
}

/** Camada 1 (HUD fixo do jogo): não entra nas contas do ímã nem no Organizar janelas do overlay. */
export function isHudLayer(widget: HudWidget & { wmType: string }): boolean {
  return widget.wmType !== "menu" && staysInGame(widget);
}

/** Esmaece o HUD fixo quando o overlay está aberto para edição/uso das janelas de menu. */
export function shouldDimHudWidget(opts: {
  isHud: boolean;
  overlayOpen: boolean;
  onlyFixed: boolean;
  movingHud: boolean;
  dragging: boolean;
  editing: boolean;
}): boolean {
  return (
    opts.isHud &&
    opts.overlayOpen &&
    !opts.onlyFixed &&
    !opts.movingHud &&
    !opts.dragging &&
    !opts.editing
  );
}

/** Tem o olho também durante o jogo: escondido, só ele fica no lugar. */
export const GAME_BUTTON_TYPES: ReadonlySet<string> = new Set([
  "ext-gem-steps",
]);

/** Escondido no jogo pela pessoa: some com o overlay fechado e aparece apagado ao arrumar a tela. */
export const OFF_GAME_FLAG = "ext-off-game";
export const isOffGame = (widget: Pick<HudWidget, "wmFlags">) =>
  widget.wmFlags.includes(OFF_GAME_FLAG);

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Folga entre o botão e o que estiver ao lado, em px. */
const GAP = 6;

/**
 * Quanto o botão anda para a direita, a partir do canto de baixo, para não ficar em cima de
 * outro widget. Sem lugar na linha toda, fica no canto.
 */
export function hudLeft(
  own: { width: number; height: number },
  screen: { width: number; height: number },
  /** Respiro até a borda da tela. */
  edge: number,
  others: readonly Box[],
): number {
  const bottom = screen.height - edge;
  const top = bottom - own.height;
  const inRow = others
    .filter((box) => box.bottom > top && box.top < bottom)
    .sort((left, right) => left.left - right.left);
  let left = edge;

  for (const box of inRow) {
    if (box.left < left + own.width + GAP && box.right + GAP > left) {
      left = box.right + GAP;
    }
  }

  return left + own.width > screen.width - edge ? edge : left;
}
