import { describe, expect, it } from "vitest";
import { gemSteps, stepsWeight } from "./gem-steps";

const family = (name: string) => name.replace(/ I+$/, "");
const plan = (missing: string[], misfits: string[], extra: string[]) =>
  gemSteps({ missing, misfits, extra }, family);

describe("passos dos reforços", () => {
  it("a mesma gema mais forte entra no lugar da mais fraca", () => {
    expect(plan(["Feeding Frenzy II"], [], ["Feeding Frenzy I"])).toEqual([
      {
        kind: "upgrade",
        put: "Feeding Frenzy II",
        take: "Feeding Frenzy I",
        useless: false,
      },
    ]);
  });

  it("a que falta entra no lugar da que não funciona, antes da que só sobra", () => {
    const steps = plan(
      ["Loyalty"],
      ["Rapid Attacks I"],
      ["Efficiency I", "Rapid Attacks I"],
    );
    expect(steps[0]).toEqual({
      kind: "swap",
      put: "Loyalty",
      take: "Rapid Attacks I",
      useless: true,
    });
    expect(steps[1]).toMatchObject({ kind: "remove", take: "Efficiency I" });
  });

  it("sem nada para tirar, é só colocar", () => {
    expect(plan(["Loyalty"], [], [])).toEqual([
      { kind: "add", put: "Loyalty", useless: false },
    ]);
  });

  it("põe o que muda mais primeiro", () => {
    const steps = plan(
      ["Feeding Frenzy II", "Loyalty", "Last Gasp"],
      [],
      ["Feeding Frenzy I", "Efficiency I"],
    );
    expect(steps.map((s) => s.kind)).toEqual(["add", "swap", "upgrade"]);
    expect(stepsWeight(steps)).toBe(6);
  });
});
