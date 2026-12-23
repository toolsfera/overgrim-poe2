import { readFixture } from "../../test-support/fixtures";
import { parseBuildPlan } from "./parse-build-plan";
import { planStageForLevel, upcomingRespecs } from "./plan-stage";

const plan = parseBuildPlan(
  readFixture("build-plans/maxroll/minion-army-lich.build.json"),
)._unsafeUnwrap();

describe("planStageForLevel", () => {
  it("nível 10: só gemas e supports da faixa 9–14", () => {
    const stage = planStageForLevel(plan, 10);
    expect(
      stage.gems.every((g) => g.levels.min === 9 && g.levels.max === 14),
    ).toBe(true);
    const volcano = stage.gems.find((g) => g.gemId === "SkillGemVolcano")!;
    expect(volcano.supports.map((s) => s.gemId)).toEqual([
      "SupportGemArcaneSurge",
      "SupportGemOverabundance",
    ]);
  });

  it("antes do respec inclui os nós de 1–44 e exclui os de 45+", () => {
    const ids = planStageForLevel(plan, 44).passives.map((p) => p.nodeId);
    expect(ids).toContain("slowed_enemies6");
    expect(ids).not.toContain("minion_reservation2___");
  });

  it("depois do respec troca os nós", () => {
    const ids = planStageForLevel(plan, 45).passives.map((p) => p.nodeId);
    expect(ids).not.toContain("slowed_enemies6");
    expect(ids).toContain("minion_reservation2___");
  });
});

describe("upcomingRespecs", () => {
  it("avisa no nível 30 que três nós saem no 45", () => {
    const respecs = upcomingRespecs(plan, 30);
    expect(respecs.map((r) => [r.passive.nodeId, r.atLevel])).toEqual([
      ["slowed_enemies6", 45],
      ["slowed_enemies8", 45],
      ["slowed_enemies10", 45],
    ]);
  });

  it("não avisa nada depois do respec", () => {
    expect(upcomingRespecs(plan, 50)).toEqual([]);
  });
});
