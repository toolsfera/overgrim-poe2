import { beforeEach, describe, expect, it } from "vitest";
import {
  clearMinimizedWidgets,
  computeMinimizedDock,
  minimizedSignature,
  PILL_GAP,
  setMinimizedWidget,
} from "./minimized-dock";

beforeEach(() => {
  clearMinimizedWidgets();
});

describe("minimized-dock", () => {
  it("retorna null quando não há widgets ocultos ou tela inválida", () => {
    expect(computeMinimizedDock([], { width: 1920, height: 1080 })).toBeNull();
    expect(
      computeMinimizedDock([{ id: "a", width: 50 }], {
        width: 0,
        height: 1080,
      }),
    ).toBeNull();
  });

  it("alinha múltiplos widgets em linha horizontal com gap de 6px dentro da bandeja", () => {
    const layout = computeMinimizedDock(
      [
        { id: "gemas", width: 50 },
        { id: "xp", width: 28 },
        { id: "notas", width: 50 },
      ],
      { width: 1920, height: 1080 },
    )!;
    expect(layout.slots.gemas.top).toBe(layout.slots.xp.top);
    expect(layout.slots.xp.top).toBe(layout.slots.notas.top);
    expect(layout.slots.xp.left).toBe(
      layout.slots.gemas.left + layout.slots.gemas.width + PILL_GAP,
    );
    expect(layout.slots.notas.left).toBe(
      layout.slots.xp.left + layout.slots.xp.width + PILL_GAP,
    );
    expect(layout.tray.width).toBe(50 + 28 + 50 + PILL_GAP * 2 + 10);
  });

  it("posiciona a bandeja no canto superior direito (top 10, right 12)", () => {
    const layout = computeMinimizedDock([{ id: "gemas", width: 50 }], {
      width: 1920,
      height: 1080,
    })!;
    expect(layout.tray.top).toBe(10);
    expect(layout.tray.left + layout.tray.width).toBe(1920 - 12);

    const multi = computeMinimizedDock(
      [
        { id: "a", width: 50 },
        { id: "b", width: 50 },
      ],
      { width: 1366, height: 768 },
    )!;
    expect(multi.tray.top).toBe(10);
    expect(multi.tray.left + multi.tray.width).toBe(1366 - 12);
    expect(multi.slots.b.left).toBe(
      multi.slots.a.left + multi.slots.a.width + PILL_GAP,
    );
  });

  it("mantém ordem estável e remove corretamente", () => {
    setMinimizedWidget("gemas", true, 50);
    setMinimizedWidget("mapa", true, 28);
    expect(minimizedSignature.value).toBe("gemas:50|mapa:28");

    setMinimizedWidget("gemas", true, 28);
    expect(minimizedSignature.value).toBe("gemas:28|mapa:28");

    setMinimizedWidget("gemas", false, 0);
    expect(minimizedSignature.value).toBe("mapa:28");
  });
});
