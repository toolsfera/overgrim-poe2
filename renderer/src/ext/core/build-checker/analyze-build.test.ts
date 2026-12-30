import { describe, expect, it } from "vitest";
import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { analyzeBuild } from "./analyze-build";
import { parseFundamentalsRules } from "./rules";

const rules = parseFundamentalsRules(
  readPublicFile("ext-data/build-checker/rules.json"),
)._unsafeUnwrap();
const xml = readFixture("pob/synthetic-witch-lvl68.xml");
const planJson = readFixture("build-plans/synthetic-minions.build.json");

describe("analyzeBuild", () => {
  it("junta fundamentos e diff do guia, por prioridade", () => {
    const analysis = analyzeBuild(xml, planJson, rules)._unsafeUnwrap();
    expect(analysis.planName).toBeTruthy();
    const areas = new Set(analysis.findings.map((finding) => finding.area));
    expect(areas).toContain("plan");
    expect(areas).toContain("resistances");
    const priorities = analysis.findings.map((finding) => finding.priority);
    expect(priorities).toEqual(
      [...priorities].sort((left, right) => right - left),
    );
  });

  it("sem guia, só os fundamentos", () => {
    const analysis = analyzeBuild(xml, undefined, rules)._unsafeUnwrap();
    expect(analysis.planName).toBeUndefined();
    expect(analysis.findings.some((finding) => finding.area === "plan")).toBe(
      false,
    );
  });

  it("diz qual das entradas falhou", () => {
    expect(
      analyzeBuild("<x/>", undefined, rules)._unsafeUnwrapErr().source,
    ).toBe("pob");
    expect(analyzeBuild(xml, "{", rules)._unsafeUnwrapErr().source).toBe(
      "plan",
    );
  });
});
