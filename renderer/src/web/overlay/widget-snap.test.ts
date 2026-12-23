import { describe, expect, it } from "vitest";
import { ownEdges, snapPoint } from "./widget-snap";

const screen = { width: 1920, height: 1080 };
const other = { left: 100, top: 200, right: 500, bottom: 600 };

describe("snapPoint", () => {
  it("puxa para a borda de outro widget e pede linha-guia", () => {
    expect(snapPoint({ x: 506, y: 197 }, [other], screen)).toEqual({
      x: 500,
      y: 200,
      guideX: 500,
      guideY: 200,
    });
  });

  it("encaixa no centro de outro widget", () => {
    expect(snapPoint({ x: 303, y: 700 }, [other], screen).x).toBe(300);
  });

  it("encaixa na borda da tela sem linha-guia", () => {
    const r = snapPoint({ x: 6, y: 1075 }, [], screen);
    expect(r).toEqual({ x: 0, y: 1080, guideX: undefined, guideY: undefined });
  });

  it("longe de bordas, arredonda para a grade de 8 px", () => {
    expect(snapPoint({ x: 803, y: 845 }, [], screen)).toMatchObject({
      x: 800,
      y: 848,
    });
  });

  it("encaixa também o lado oposto ao que se arrasta", () => {
    const own = ownEdges("tl", { width: 200, height: 100 });
    // Arrastando o canto de cima à esquerda, a borda direita (x + 200) gruda em 100.
    const r = snapPoint({ x: -96, y: 495 }, [other], screen, own);
    expect(r).toMatchObject({ x: -100, guideX: 100, y: 500, guideY: 600 });
  });
});
