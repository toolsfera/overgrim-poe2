import { valueBand } from "./bands";
import type { WaystoneWeights } from "./types";

const weights = {
  value: { bands: { mediumAt: 60, highAt: 120 } },
} as WaystoneWeights;

describe("valueBand", () => {
  it("separa baixo, médio e alto pelos limites dos pesos", () => {
    expect(valueBand(59.9, weights)).toBe("low");
    expect(valueBand(60, weights)).toBe("medium");
    expect(valueBand(119, weights)).toBe("medium");
    expect(valueBand(120, weights)).toBe("high");
  });
});
