import { expect, it } from "vitest";
import { en } from "./en";
import { pt } from "./pt";

const keysOf = (node: unknown, path = ""): string[] =>
  typeof node === "object" && node !== null && !Array.isArray(node)
    ? Object.entries(node).flatMap(([key, value]) =>
        keysOf(value, path ? `${path}.${key}` : key),
      )
    : [path];

/** Os tipos só acusam o que falta em português; texto que sobrou de um lado passa por eles. */
it("português e inglês têm as mesmas chaves", () => {
  expect(keysOf(pt).sort()).toEqual(keysOf(en).sort());
});
