import type { DangerRule } from "../../core/waystone/evaluate-waystone";
import { overrideRows } from "./override-rows";

const mods = [
  { statRef: "a", text: "Monsters deal extra Fire" },
  { statRef: "b", text: "Monsters deal extra Cold" },
  { statRef: "c", text: "Players have reduced Regen" },
];
const rule: DangerRule = {
  decision: "warning",
  severity: 2,
  presetIds: ["base"],
  fromUser: false,
};

describe("overrideRows", () => {
  it("sem busca, mostra só os mods ajustados", () => {
    const result = overrideRows(mods, "", new Map(), [
      { statRef: "c", decision: "ignore" },
    ]);
    expect(result.rows.map((row) => row.mod.statRef)).toEqual(["c"]);
    expect(result.total).toBe(1);
  });

  it("sem busca e sem ajustes, a lista fica vazia", () => {
    expect(overrideRows(mods, " ", new Map(), []).rows).toEqual([]);
  });

  it("com busca, exige todas as palavras e põe ajustados e presets primeiro", () => {
    const result = overrideRows(
      mods,
      "monsters EXTRA",
      new Map([["b", rule]]),
      [{ statRef: "a", decision: "deadly" }],
    );
    expect(result.rows.map((row) => row.mod.statRef)).toEqual(["a", "b"]);
    expect(result.rows[1].presetRule).toBe(rule);
  });
});
