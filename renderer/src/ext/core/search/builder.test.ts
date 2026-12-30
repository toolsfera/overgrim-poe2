import { describe, expect, it } from "vitest";
import { buildFromTerms, termFragment, type StatText } from "./builder";

const stats: Record<string, StatText> = {
  "# to maximum Life": {
    text: "# de vida máxima",
    others: ["# de mana máximo"],
  },
};
const resolve = (ref: string) => stats[ref];

describe("montador livre", () => {
  it("texto vira literal sem caixa; aspas e ! do papel saem", () => {
    expect(
      termFragment(
        { kind: "text", role: "all", value: 'Corrompido (1)"' },
        resolve,
      ),
    ).toEqual({ ok: true, fragment: "corrompido \\(1\\)" });
    expect(
      termFragment({ kind: "text", role: "none", value: "!queimado" }, resolve),
    ).toEqual({ ok: true, fragment: "queimado" });
  });

  it("regex inválida e stat sem texto dão erro", () => {
    expect(
      termFragment({ kind: "regex", role: "all", value: "(a" }, resolve),
    ).toEqual({ ok: false, error: "invalid-regex" });
    expect(
      termFragment({ kind: "stat", role: "all", value: "nada" }, resolve),
    ).toEqual({ ok: false, error: "missing-stat" });
    expect(
      termFragment({ kind: "text", role: "all", value: '  "" ' }, resolve),
    ).toEqual({ ok: false, error: "empty" });
  });

  it("stat usa a linha do jogo e o mínimo", () => {
    const result = termFragment(
      { kind: "stat", role: "all", value: "# to maximum Life", min: 60 },
      resolve,
    );
    expect(result).toEqual({
      ok: true,
      fragment: "([7-9]\\d|6\\d|\\d\\d\\d).*máxima",
    });
  });

  it("junta por papel", () => {
    expect(
      buildFromTerms([
        { role: "all", fragment: "a" },
        { role: "any", fragment: "b" },
        { role: "none", fragment: "c" },
        { role: "all", fragment: "d" },
        { role: "any", fragment: "e" },
        { role: "none", fragment: "f" },
      ]),
    ).toBe('"a" "d" "b|e" "!c|f"');
    expect(buildFromTerms([])).toBe("");
  });
});
