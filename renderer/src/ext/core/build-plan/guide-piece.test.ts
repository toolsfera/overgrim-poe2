import { expect, it } from "vitest";
import { guidePieceType } from "./guide-piece";

const base = (type: string) => ({ type, tags: [] });
const tiers = {
  bases: {
    "Plumed Focus": base("Focus"),
    "Emblem Crest Shield": base("Shield"),
    "Bone Wand": base("Wand"),
    "Rattling Sceptre": base("Sceptre"),
  },
};

it("avisa quando o guia usa outro tipo de peça no lugar", () => {
  const type = (mine: string | undefined, ...wanted: string[]) =>
    guidePieceType(tiers, mine, wanted);
  expect(type("Plumed Focus", "Emblem Crest Shield")).toBe("Shield");
  expect(type("Emblem Crest Shield", "Emblem Crest Shield")).toBeUndefined();
  // Varinha numa mão e cetro na outra: o cetro é do guia também.
  expect(
    type("Rattling Sceptre", "Bone Wand", "Rattling Sceptre"),
  ).toBeUndefined();
  // Sem guia, ou base que os dados não conhecem: não inventa.
  expect(type("Plumed Focus")).toBeUndefined();
  expect(type("Plumed Focus", "Base Nova")).toBeUndefined();
  expect(type(undefined, "Emblem Crest Shield")).toBeUndefined();
});
