import type { SnapshotSkill } from "../build-checker/types";
import { stageRange, stageStep } from "./stage-step";
import type { BuildPlan, PlannedGem } from "./types";

const gem = (
  gemId: string,
  min: number,
  max: number,
  supports: string[] = [],
): PlannedGem => ({
  gemId,
  metadataPath: gemId,
  levels: { min, max },
  supports: supports.map((id) => ({
    gemId: id,
    metadataPath: id,
    levels: { min, max },
  })),
});
const plan: BuildPlan = {
  name: "Guia",
  passives: [],
  slots: [],
  gems: [
    gem("SkillGemVolcano", 1, 29),
    gem("SkillGemRagingSpirits", 1, 39, ["SupportGemFeedingFrenzy"]),
    gem("SkillGemRagingSpirits", 40, 49, ["SupportGemFeedingFrenzyTwo"]),
    gem("SkillGemSummonSpectre", 40, 49),
    gem("SkillGemRagingSpirits", 50, 100, ["SupportGemFeedingFrenzyTwo"]),
  ],
};
const group = (...ids: string[]): SnapshotSkill => ({
  enabled: true,
  gems: ids.map((gemId) => ({
    gemId,
    name: gemId,
    level: 1,
    quality: 0,
    isSupport: gemId.startsWith("Support"),
    enabled: true,
  })),
});
const character = {
  level: 42,
  skills: [
    group("SkillGemRagingSpirits", "SupportGemFeedingFrenzy"),
    group("SkillGemVolcano"),
    group("SkillGemFavorita"),
  ],
};

it("acha o trecho de níveis em que o guia não muda", () => {
  expect(stageRange(plan, 12)).toEqual({ min: 1, max: 29 });
  expect(stageRange(plan, 30)).toEqual({ min: 30, max: 39 });
  expect(stageRange(plan, 43)).toEqual({ min: 40, max: 49 });
  expect(stageRange(plan, 90)).toEqual({ min: 50, max: 100 });
});

it("diz o que entra, o que sai e o suporte que falta, sem cobrar escolhas", () => {
  const step = stageStep(character, plan, 43);
  expect(step.stale).toBe(false);
  expect(step.changes).toEqual([
    { id: "SkillGemSummonSpectre", kind: "add", gem: "Summon Spectre" },
    { id: "-SkillGemVolcano", kind: "remove", gem: "Volcano" },
    {
      id: "SkillGemRagingSpirits+SupportGemFeedingFrenzyTwo",
      kind: "support",
      gem: "Feeding Frenzy II",
      skill: "Raging Spirits",
    },
  ]);
});

it("tira o que o jogador não vai usar e avisa quando a build é de outra etapa", () => {
  const skipped = ["SkillGemSummonSpectre", "-SkillGemVolcano"];
  expect(stageStep(character, plan, 43, skipped).changes).toHaveLength(1);
  expect(stageStep(character, plan, 50).stale).toBe(true);
});
