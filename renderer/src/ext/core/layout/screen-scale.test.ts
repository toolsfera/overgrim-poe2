import { expect, it } from "vitest";
import { scaleFor } from "./screen-scale";

it.each([
  [1440, 1],
  [1080, 1],
  [864, 1],
  [768, 768 / 850],
  [720, 0.85],
  [600, 0.85],
  [0, 1],
])("tela de %i px de altura", (height, scale) => {
  expect(scaleFor(height)).toBeCloseTo(scale);
});
