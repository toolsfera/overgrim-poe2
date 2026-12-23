import { halfWidth } from "./item-columns";

it("divide o espaço ao meio, sem passar da largura da janela de preço", () => {
  expect(halfWidth(120)).toBe(42);
  // 2560×1440 com 125% de zoom e letra 18: sobram uns 74 rem.
  expect(halfWidth(74)).toBe(37);
  expect(halfWidth(60)).toBeNull();
});
