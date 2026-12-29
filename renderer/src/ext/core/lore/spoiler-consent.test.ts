import { describe, expect, it } from "vitest";
import { confirmedAct, consentFor, type SpoilerScope } from "./spoiler-consent";

const consent = (scope: SpoilerScope) => ({
  scope,
  at: "2026-12-29T16:00:00.000Z",
  app: "0.1.1",
});

describe("confirmação de spoiler", () => {
  it("sem confirmação, nada abre", () => {
    expect(confirmedAct([])).toBe(0);
    expect(consentFor([], "all")).toBeUndefined();
    expect(consentFor([], 2)).toBeUndefined();
  });

  it("confirmar um ato vale para os anteriores, nunca para os seguintes", () => {
    const list = [consent(3)];
    expect(confirmedAct(list)).toBe(3);
    expect(consentFor(list, 2)).toBeDefined();
    expect(consentFor(list, 4)).toBeUndefined();
    expect(consentFor(list, "all")).toBeUndefined();
  });

  it("a campanha toda vale para qualquer ato, mas não para o primeiro jogo", () => {
    const list = [consent("all")];
    expect(consentFor(list, 6)).toBeDefined();
    expect(consentFor(list, "poe1")).toBeUndefined();
    expect(confirmedAct(list)).toBe(0);
  });
});
