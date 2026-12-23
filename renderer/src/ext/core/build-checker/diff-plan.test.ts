import { describe, expect, it } from "vitest";
import { readFixture } from "../../test-support/fixtures";
import { parseBuildPlan } from "../build-plan/parse-build-plan";
import { parsePobXml } from "../pob/parse-pob-xml";
import { diffAgainstPlan } from "./diff-plan";
import type { CharacterSnapshot } from "./types";

const plan = parseBuildPlan(
  readFixture("build-plans/maxroll/minion-army-lich.build.json"),
)._unsafeUnwrap();

describe("diffAgainstPlan", () => {
  it("lista skills, supports e únicos que faltam na etapa do nível", () => {
    const character = parsePobXml(
      readFixture("pob/synthetic-witch-lvl68.xml"),
    )._unsafeUnwrap();
    const findings = diffAgainstPlan(character, plan);

    // O personagem sintético usa Enfolding Dawn (pedido pelo guia) e não tem Bones of Ullr.
    const uniques = findings.filter((f) => f.kind === "plan-unique-missing");
    expect(uniques.map((f) => f.params)).toEqual([
      { slot: "boots", unique: "Bones of Ullr" },
    ]);

    // Tudo o que é pedido como skill e não está no personagem aparece; o que está, não.
    const missingSkills = findings
      .filter((f) => f.kind === "plan-skill-missing")
      .map((f) => f.params.gem);
    expect(missingSkills).not.toContain("Unearth");
    expect(missingSkills.length).toBeGreaterThan(0);
  });

  it("aponta support faltando no grupo da skill", () => {
    const character: CharacterSnapshot = {
      level: 5,
      stats: {},
      items: [],
      skills: [
        {
          enabled: true,
          gems: [
            {
              gemId: "SkillGemVolcano",
              name: "Volcano",
              level: 5,
              quality: 0,
              isSupport: false,
              enabled: true,
            },
          ],
        },
      ],
    };
    const findings = diffAgainstPlan(character, plan);
    const supports = findings.filter((f) => f.kind === "plan-support-missing");
    expect(supports.map((f) => f.params)).toContainEqual({
      gem: "Volcano",
      support: "Overabundance",
    });
  });

  it("gemas desligadas não contam", () => {
    const character: CharacterSnapshot = {
      level: 5,
      stats: {},
      items: [],
      skills: [
        {
          enabled: true,
          gems: [
            {
              gemId: "SkillGemUnearth",
              name: "Unearth",
              level: 5,
              quality: 0,
              isSupport: false,
              enabled: false,
            },
          ],
        },
      ],
    };
    const missing = diffAgainstPlan(character, plan)
      .filter((f) => f.kind === "plan-skill-missing")
      .map((f) => f.params.gem);
    expect(missing).toContain("Unearth");
  });
});
