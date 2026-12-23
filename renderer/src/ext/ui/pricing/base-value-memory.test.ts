import { describe, expect, it } from "vitest";
import { rememberValue } from "./base-value-memory";

describe("rememberValue", () => {
  it("compara com a avaliação anterior da mesma peça", () => {
    expect(
      rememberValue("a", { mods: 1, build: "low", market: "keep" }),
    ).toBeUndefined();
    expect(
      rememberValue("a", { mods: 2, build: "keep", market: "maybe" }),
    ).toEqual({ build: 1, market: -1, mods: 1 });
    // Ctrl+E de novo sem mudar nada: mesma comparação.
    expect(
      rememberValue("a", { mods: 2, build: "keep", market: "maybe" }),
    ).toEqual({ build: 1, market: -1, mods: 1 });
  });
});
