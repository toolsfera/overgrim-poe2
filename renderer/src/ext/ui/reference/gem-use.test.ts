import { describe, expect, it } from "vitest";
import { gemUse } from "./gem-use";

const gem = (name: string, isSupport = false) => ({
  gemId: name,
  name,
  level: 7,
  quality: 0,
  isSupport,
  enabled: true,
});
const levels = { min: 12, max: 100 };

describe("gemUse", () => {
  it("diz onde a build e o guia usam cada gema, sem repetir as etapas do guia", () => {
    const planned = (gemId: string) => ({
      gemId,
      metadataPath: gemId,
      levels,
      supports: [{ gemId: "SupportGemPin", metadataPath: "", levels }],
    });
    const use = gemUse(
      {
        skills: [
          { enabled: true, gems: [gem("Volcano"), gem("Pin", true)] },
          { enabled: false, gems: [gem("Pounce")] },
        ],
      },
      { gems: [planned("SkillGemVolcano"), planned("SkillGemVolcano")] },
    );
    expect(use.get("Volcano")).toEqual([
      { from: "build", level: 7, skill: undefined },
      { from: "guide", level: 12 },
    ]);
    expect(use.get("Pin")).toEqual([
      { from: "build", level: 7, skill: "Volcano" },
      { from: "guide", level: 12, skill: "Volcano" },
    ]);
    expect(use.has("Pounce")).toBe(false);
  });
});
