import { readFixture } from "../../test-support/fixtures";
import { parseBuildPlan } from "./parse-build-plan";
import { planStageForLevel, upcomingRespecs } from "./plan-stage";

const plan = parseBuildPlan(
  readFixture("build-plans/synthetic-minions.build.json"),
)._unsafeUnwrap();

describe("planStageForLevel", () => {
  it("nível 10: só gemas e supports da faixa 9–14", () => {
    const stage = planStageForLevel(plan, 10);
    expect(
      stage.gems.every((gem) => gem.levels.min === 9 && gem.levels.max === 14),
    ).toBe(true);
    const volcano = stage.gems.find((gem) => gem.gemId === "SkillGemVolcano")!;
    expect(volcano.supports.map((support) => support.gemId)).toEqual([
      "SupportGemArcaneSurge",
      "SupportGemOverabundance",
    ]);
  });

  it("antes do respec inclui os nós de 1–44 e exclui os de 45+", () => {
    const ids = planStageForLevel(plan, 44).passives.map(
      (passive) => passive.nodeId,
    );
    expect(ids).toContain("slowed_enemies6");
    expect(ids).not.toContain("minion_reservation2___");
  });

  it("depois do respec troca os nós", () => {
    const ids = planStageForLevel(plan, 45).passives.map(
      (passive) => passive.nodeId,
    );
    expect(ids).not.toContain("slowed_enemies6");
    expect(ids).toContain("minion_reservation2___");
  });
});

describe("upcomingRespecs", () => {
  it("avisa no nível 30 que três nós saem no 45", () => {
    const respecs = upcomingRespecs(plan, 30);
    expect(
      respecs.map((respec) => [respec.passive.nodeId, respec.atLevel]),
    ).toEqual([
      ["slowed_enemies6", 45],
      ["slowed_enemies8", 45],
      ["slowed_enemies10", 45],
    ]);
  });

  it("não avisa nada depois do respec", () => {
    expect(upcomingRespecs(plan, 50)).toEqual([]);
  });
});
