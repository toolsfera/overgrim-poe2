import { expect, it } from "vitest";
import { boxesOverlap, firstStepRows } from "./first-steps";

const none = { log: false, price: false, build: false, filter: false };

it("só o primeiro que falta fica em destaque, mesmo com um de trás já feito", () => {
  const next = (done: typeof none) =>
    firstStepRows(done)
      .filter((row) => row.next)
      .map(({ id }) => id);
  expect(next(none)).toEqual(["log"]);
  expect(next({ ...none, log: true, build: true })).toEqual(["price"]);
  expect(next({ log: true, price: true, build: true, filter: true })).toEqual(
    [],
  );
});

describe("área dos Primeiros Passos", () => {
  const card = { left: 10, right: 110, top: 10, bottom: 90 };

  it.each([
    [{ left: 100, right: 160, top: 20, bottom: 60 }, true],
    [{ left: 110, right: 160, top: 20, bottom: 60 }, false],
    [{ left: 40, right: 40, top: 20, bottom: 60 }, false],
    [{ left: 20, right: 60, top: 90, bottom: 115 }, false],
  ])("detecta só uma interseção com área %j", (widget, overlaps) => {
    expect(boxesOverlap(card, widget)).toBe(overlaps);
  });
});
