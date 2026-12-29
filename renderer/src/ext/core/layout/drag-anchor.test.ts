import { describe, expect, it } from "vitest";
import { anchorFor, anchorPoint, keepInside } from "./drag-anchor";

const screen = { width: 1000, height: 800 };
const own = { width: 200, height: 100 };
const corners = ["tl", "tr", "br", "bl"];
const all = [...corners, "tc", "bc", "cl", "cr", "cc"];

describe("arrastar a janela inteira", () => {
  it("se prende ao lado mais perto, sem sair do lugar", () => {
    for (const corner of [
      { x: 0, y: 0 },
      { x: 799, y: 699 },
      { x: 400, y: 10 },
      { x: 400, y: 350 },
      { x: 30, y: 600 },
    ]) {
      const anchor = anchorFor(corner, own, screen, all);
      const back = anchorPoint(anchor.pos, { x: 0, y: 0 }, own);
      expect((anchor.x / 100) * screen.width - back.x).toBeCloseTo(corner.x);
      expect((anchor.y / 100) * screen.height - back.y).toBeCloseTo(corner.y);
    }

    expect(anchorFor({ x: 0, y: 0 }, own, screen, all).pos).toBe("tl");
    expect(anchorFor({ x: 799, y: 699 }, own, screen, all).pos).toBe("br");
    expect(anchorFor({ x: 400, y: 10 }, own, screen, all).pos).toBe("tc");
  });

  it("só usa os pontos que a janela aceita", () => {
    expect(anchorFor({ x: 410, y: 10 }, own, screen, corners).pos).toBe("tr");
    expect(anchorFor({ x: 0, y: 0 }, own, screen, ["cc"]).pos).toBe("cc");
  });

  it("não deixa sair da tela, nem quando é maior que ela", () => {
    expect(keepInside({ x: -50, y: 790 }, own, screen)).toEqual({
      x: 0,
      y: 699,
    });
    expect(
      keepInside({ x: 40, y: 40 }, { width: 2000, height: 100 }, screen).x,
    ).toBe(0);
  });
});
