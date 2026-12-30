import { describe, expect, it } from "vitest";
import { gemSteps, socketOrb, stepsWeight } from "./gem-steps";

const family = (name: string) => name.replace(/ I+$/, "");
const plan = (
  missing: string[],
  misfits: string[],
  extra: string[],
  linked = misfits.length + extra.length,
) => gemSteps({ missing, misfits, extra, linked }, family);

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

  it("com os encaixes de nascença ocupados, diz qual encaixe falta abrir", () => {
    const steps = plan(["Rage III", "Loyalty"], [], [], 3);
    expect(steps.map((step) => step.socket)).toEqual([4, 5]);
    expect(steps.map((step) => socketOrb(step.socket!))).toEqual([
      "Greater Jeweller's Orb",
      "Perfect Jeweller's Orb",
    ]);
    expect(plan(["Loyalty"], [], [], 1)[0].socket).toBeUndefined();
  });

  it("abrir encaixe vem depois da troca", () => {
    const steps = plan(["Rage III", "Loyalty"], [], ["Efficiency I"], 3);
    expect(steps.map((step) => step.kind)).toEqual(["swap", "add"]);
  });

  it("põe o que muda mais primeiro", () => {
    const steps = plan(
      ["Feeding Frenzy II", "Loyalty", "Last Gasp"],
      [],
      ["Feeding Frenzy I", "Efficiency I"],
      0,
    );
    expect(steps.map((step) => step.kind)).toEqual(["add", "swap", "upgrade"]);
    expect(stepsWeight(steps)).toBe(6);
  });
});
