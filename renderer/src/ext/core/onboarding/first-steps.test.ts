import { expect, it } from "vitest";
import { firstStepRows } from "./first-steps";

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
