import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectGemCuttingScreen,
  watchGemScreen,
} from "../../main/src/ext/windowing/gem-screen";

const TICK = 650;
const black = Buffer.alloc(640 * 360 * 4);

function setup() {
  const sent: string[] = [];
  const watcher = watchGemScreen(
    {
      bounds: { width: 640, height: 360 },
      screenshot: () => black,
    } as never,
    {
      sendEventTo: (_to: string, event: { payload: { screen: string } }) =>
        sent.push(event.payload.screen),
    } as never,
    () => true,
  );
  return { sent, watcher };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("tela de Lapidação", () => {
  it("avisa a primeira leitura, para o modo salvo na última sessão não ficar preso", () => {
    const { sent, watcher } = setup();
    watcher.setWatching(true);
    vi.advanceTimersByTime(TICK * 5);
    expect(sent).toEqual(["skills"]);
    watcher.setWatching(false);
  });

  it("para de olhar a tela quando ninguém usa", () => {
    const { sent, watcher } = setup();
    watcher.setWatching(true);
    watcher.setWatching(false);
    vi.advanceTimersByTime(TICK * 5);
    expect(sent).toEqual([]);
  });
});

function makeBgra(
  width: number,
  height: number,
  fill: [number, number, number],
): Uint8Array {
  const buf = new Uint8Array(width * height * 4);

  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = fill[2];
    buf[i + 1] = fill[1];
    buf[i + 2] = fill[0];
    buf[i + 3] = 255;
  }

  return buf;
}

function paintRect(
  buf: Uint8Array,
  width: number,
  height: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
  rgb: [number, number, number],
): void {
  const sx0 = Math.max(0, Math.floor(left));
  const sy0 = Math.max(0, Math.floor(top));
  const sx1 = Math.min(width, Math.ceil(right));
  const sy1 = Math.min(height, Math.ceil(bottom));

  for (let row = sy0; row < sy1; row++) {
    for (let column = sx0; column < sx1; column++) {
      const i = (row * width + column) * 4;
      buf[i] = rgb[2];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[0];
    }
  }
}

describe("detectGemCuttingScreen", () => {
  it("reconhece os 3 marcos da janela de Lapidação de Gemas", () => {
    const width = 1920;
    const height = 1080;
    const centerX = width * 0.5;
    const frame = makeBgra(width, height, [70, 68, 64]);
    // Faixa dourada do título.
    paintRect(
      frame,
      width,
      height,
      centerX - 0.1 * height,
      0.042 * height,
      centerX + 0.1 * height,
      0.062 * height,
      [187, 170, 114],
    );
    // Botão vermelho de fechar no canto superior direito.
    paintRect(
      frame,
      width,
      height,
      centerX + 0.36 * height,
      0.066 * height,
      centerX + 0.382 * height,
      0.086 * height,
      [165, 38, 30],
    );
    // Barra escura de busca no rodapé.
    paintRect(
      frame,
      width,
      height,
      centerX - 0.11 * height,
      0.91 * height,
      centerX + 0.11 * height,
      0.935 * height,
      [24, 23, 20],
    );

    expect(detectGemCuttingScreen(frame, width, height)).toBe(true);
  });

  it("não dispara em tela comum, só com título ou só com barra escura", () => {
    const width = 1920;
    const height = 1080;
    const centerX = width * 0.5;
    const plain = makeBgra(width, height, [42, 40, 38]);
    expect(detectGemCuttingScreen(plain, width, height)).toBe(false);

    // Sem botão vermelho de fechar.
    paintRect(
      plain,
      width,
      height,
      centerX - 0.1 * height,
      0.042 * height,
      centerX + 0.1 * height,
      0.062 * height,
      [187, 170, 114],
    );
    paintRect(
      plain,
      width,
      height,
      centerX - 0.11 * height,
      0.91 * height,
      centerX + 0.11 * height,
      0.935 * height,
      [24, 23, 20],
    );
    expect(detectGemCuttingScreen(plain, width, height)).toBe(false);
  });

  it("ignora buffers pequenos ou incompletos", () => {
    expect(detectGemCuttingScreen(new Uint8Array(16), 100, 100)).toBe(false);
    expect(detectGemCuttingScreen(new Uint8Array(10), 1920, 1080)).toBe(false);
  });
});
