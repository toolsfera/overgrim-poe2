import type { ServerEvents } from "../../server";
import type { GameWindow } from "../../windowing/GameWindow";

const POLL_MS = 650;
const LEAVE_CONFIRM_TICKS = 2;
const CENTER_FRACS = [0.46, 0.48, 0.5, 0.52, 0.54, 0.56];

type PixelCheck = (red: number, green: number, blue: number) => boolean;

/**
 * Amostra leve de pixels (BGRA) em uma caixa relativa à altura da janela e ao centro horizontal.
 */
function regionFrac(
  bgra: Uint8Array,
  width: number,
  height: number,
  centerX: number,
  dx0: number,
  dy0: number,
  dx1: number,
  dy1: number,
  pred: PixelCheck,
): number {
  const startX = Math.max(0, Math.floor(centerX + dx0 * height));
  const startY = Math.max(0, Math.floor(dy0 * height));
  const endX = Math.min(width, Math.floor(centerX + dx1 * height));
  const endY = Math.min(height, Math.floor(dy1 * height));

  if (endX <= startX || endY <= startY) {
    return 0;
  }

  const stepX = Math.max(1, Math.floor((endX - startX) / 24));
  const stepY = Math.max(1, Math.floor((endY - startY) / 12));
  let total = 0;
  let hits = 0;

  for (let posY = startY; posY < endY; posY += stepY) {
    for (let posX = startX; posX < endX; posX += stepX) {
      const i = (posY * width + posX) * 4;
      total++;

      if (pred(bgra[i + 2], bgra[i + 1], bgra[i])) {
        hits++;
      }
    }
  }

  return total > 0 ? hits / total : 0;
}

/**
 * Detecta a janela de Lapidação de Gemas (Gemcutting) do PoE 2 por 3 marcos visuais independentes
 * de idioma: faixa dourada do título, botão vermelho de fechar e barra escura de busca no rodapé.
 * Leitura 100% passiva e local (~400 pixels amostrados), sem OCR nem leitura de memória.
 */
export function detectGemCuttingScreen(
  bgra: Uint8Array,
  width: number,
  height: number,
): boolean {
  if (width < 320 || height < 240 || bgra.length < width * height * 4) {
    return false;
  }

  for (const frac of CENTER_FRACS) {
    const centerX = width * frac;
    const gold = regionFrac(
      bgra,
      width,
      height,
      centerX,
      -0.1,
      0.042,
      0.1,
      0.062,
      (red, green, blue) => red > 145 && green > 115 && red - blue > 30,
    );

    if (gold < 0.35) {
      continue;
    }

    const closeRed = regionFrac(
      bgra,
      width,
      height,
      centerX,
      0.355,
      0.062,
      0.388,
      0.09,
      (red, green, blue) => red > 115 && green < 70 && blue < 60,
    );

    if (closeRed < 0.025) {
      continue;
    }

    const searchDark = regionFrac(
      bgra,
      width,
      height,
      centerX,
      -0.11,
      0.91,
      0.11,
      0.935,
      (red, green, blue) => red < 55 && green < 55 && blue < 55,
    );

    if (searchDark >= 0.55) {
      return true;
    }
  }

  return false;
}

/**
 * Observa a tela do jogo enquanto o overlay de gemas está visível e avisa quando a Lapidação abre
 * ou fecha, com pequena histerese para não alternar em um único quadro.
 */
export function watchGemScreen(
  poeWindow: GameWindow,
  server: ServerEvents,
  isLive: () => boolean,
): { setWatching: (active: boolean) => void; sync: () => void } {
  let watching = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  /** Sem leitura ainda: a primeira sempre avisa, porque a tela guarda o modo da última sessão. */
  let current: "skills" | "cut" | undefined;
  let nonCutStreak = 0;

  const stop = (): void => {
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };

  const emitScreen = (screen: "skills" | "cut"): void => {
    current = screen;
    server.sendEventTo("broadcast", {
      name: "MAIN->OVERLAY::gem-screen",
      payload: { screen },
    });
  };

  const poll = (): void => {
    if (!watching || !isLive()) {
      stop();
      return;
    }

    const { width, height } = poeWindow.bounds;

    if (width <= 0 || height <= 0) {
      return;
    }

    let buf: Buffer;

    try {
      buf = poeWindow.screenshot();
    } catch {
      return;
    }

    if (buf.length < width * height * 4) {
      return;
    }

    if (detectGemCuttingScreen(buf, width, height)) {
      nonCutStreak = 0;

      if (current !== "cut") {
        emitScreen("cut");
      }
    } else if (current !== "skills") {
      nonCutStreak++;

      if (nonCutStreak >= LEAVE_CONFIRM_TICKS) {
        nonCutStreak = 0;
        emitScreen("skills");
      }
    }
  };

  const sync = (): void => {
    if (watching && isLive()) {
      if (timer === undefined) {
        timer = setInterval(poll, POLL_MS);
      }
    } else {
      stop();
    }
  };

  const setWatching = (active: boolean): void => {
    watching = active;
    sync();
  };

  return { setWatching, sync };
}
