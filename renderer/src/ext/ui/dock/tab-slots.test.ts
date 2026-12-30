import { expect, it } from "vitest";
import { placeTabs } from "./tab-slots";

it("escolher uma aba à vista não mexe em nenhuma", () => {
  expect(placeTabs([1, 2, 3], [1, 2, 3, 4], 2, 3)).toEqual([1, 2, 3]);
});

it("escolher uma escondida troca só o último lugar", () => {
  expect(placeTabs([1, 2, 3], [1, 2, 3, 4], 4, 3)).toEqual([1, 2, 4]);
  expect(placeTabs([1, 2, 4], [1, 2, 3, 4], 1, 3)).toEqual([1, 2, 4]);
});

it("fechar abre vaga no fim; estreitar mantém a escolhida", () => {
  expect(placeTabs([1, 2, 4], [1, 3, 4], 4, 3)).toEqual([1, 4, 3]);
  expect(placeTabs([1, 2, 3, 4], [1, 2, 3, 4], 4, 2)).toEqual([1, 4]);
});
