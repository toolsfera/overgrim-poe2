import { orbAdvice } from "./orb-advice";
import type { ItemPotential, PotentialLevel } from "./potential";

const potential = (level: PotentialLevel): ItemPotential => ({
  level,
  open: 2,
  total: 30,
  useful: 9,
  added: [],
});

it("diz quando parar e quando ainda vale um orbe", () => {
  expect(orbAdvice("better", undefined)).toBe("equip");
  expect(orbAdvice("better", potential("low"))).toBe("equip");
  expect(orbAdvice("empty", potential("some"))).toBe("equip-more");
  expect(orbAdvice("worse", potential("high"))).toBe("go");
  expect(orbAdvice("worse", potential("high"), true)).toBe("risky");
  expect(orbAdvice("worse", potential("some"))).toBe("risky");
  expect(orbAdvice("worse", potential("low"))).toBe("short");
  expect(orbAdvice("worse", undefined)).toBe("full");
  expect(orbAdvice("even", undefined, false, true)).toBe("worn-full");
  expect(orbAdvice("even", potential("low"), false, true)).toBe("worn-full");
  expect(orbAdvice("even", potential("high"), false, true)).toBe("go");
  expect(orbAdvice("even", potential("some"), false, true)).toBe("risky");
});
