import { describe, expect, it } from "vitest";
import { detectGemCuttingScreen } from "../../../../../main/src/ext/windowing/gem-screen";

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
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgb: [number, number, number],
): void {
  const sx0 = Math.max(0, Math.floor(x0));
  const sy0 = Math.max(0, Math.floor(y0));
  const sx1 = Math.min(width, Math.ceil(x1));
  const sy1 = Math.min(height, Math.ceil(y1));
  for (let y = sy0; y < sy1; y++) {
    for (let x = sx0; x < sx1; x++) {
      const i = (y * width + x) * 4;
      buf[i] = rgb[2];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[0];
    }
  }
}

describe("detectGemCuttingScreen", () => {
  it("reconhece os 3 marcos da janela de Lapidação de Gemas", () => {
    const w = 1920;
    const h = 1080;
    const cx = w * 0.5;
    const frame = makeBgra(w, h, [70, 68, 64]);
    // Faixa dourada do título.
    paintRect(
      frame,
      w,
      h,
      cx - 0.1 * h,
      0.042 * h,
      cx + 0.1 * h,
      0.062 * h,
      [187, 170, 114],
    );
    // Botão vermelho de fechar no canto superior direito.
    paintRect(
      frame,
      w,
      h,
      cx + 0.36 * h,
      0.066 * h,
      cx + 0.382 * h,
      0.086 * h,
      [165, 38, 30],
    );
    // Barra escura de busca no rodapé.
    paintRect(
      frame,
      w,
      h,
      cx - 0.11 * h,
      0.91 * h,
      cx + 0.11 * h,
      0.935 * h,
      [24, 23, 20],
    );

    expect(detectGemCuttingScreen(frame, w, h)).toBe(true);
  });

  it("não dispara em tela comum, só com título ou só com barra escura", () => {
    const w = 1920;
    const h = 1080;
    const cx = w * 0.5;
    const plain = makeBgra(w, h, [42, 40, 38]);
    expect(detectGemCuttingScreen(plain, w, h)).toBe(false);

    // Sem botão vermelho de fechar.
    paintRect(
      plain,
      w,
      h,
      cx - 0.1 * h,
      0.042 * h,
      cx + 0.1 * h,
      0.062 * h,
      [187, 170, 114],
    );
    paintRect(
      plain,
      w,
      h,
      cx - 0.11 * h,
      0.91 * h,
      cx + 0.11 * h,
      0.935 * h,
      [24, 23, 20],
    );
    expect(detectGemCuttingScreen(plain, w, h)).toBe(false);
  });

  it("ignora buffers pequenos ou incompletos", () => {
    expect(detectGemCuttingScreen(new Uint8Array(16), 100, 100)).toBe(false);
    expect(detectGemCuttingScreen(new Uint8Array(10), 1920, 1080)).toBe(false);
  });
});
