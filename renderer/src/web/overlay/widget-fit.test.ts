import { describe, expect, it } from "vitest";
import { fitOnScreen } from "./widget-fit";

const size = { width: 300, height: 80 };
const screen = { width: 1000, height: 500 };

describe("fitOnScreen", () => {
  it("respeita o ponto em que o widget está preso", () => {
    expect(fitOnScreen({ pos: "bc", x: 50, y: 50 }, size, screen)).toEqual({
      x: 350,
      y: 170,
    });
  });

  it("desliza para dentro quando passaria da borda", () => {
    expect(fitOnScreen({ pos: "tl", x: 90, y: 98 }, size, screen)).toEqual({
      x: 700,
      y: 420,
    });
    expect(fitOnScreen({ pos: "br", x: 10, y: 5 }, size, screen)).toEqual({
      x: 0,
      y: 0,
    });
  });
});
