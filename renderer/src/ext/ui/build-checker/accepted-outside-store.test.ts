import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  isOutsideAccepted,
  restoreAllOutside,
} from "./accepted-outside-store";
import { selectedBuildKey } from "./selected-build";

vi.mock("../../adapters/host/tool-storage", () => ({
  useToolStorage: (_: string, initial: unknown) => ref(initial),
}));

beforeEach(() => {
  selectedBuildKey.value = "pob:build-a.xml";
  restoreAllOutside();
  selectedBuildKey.value = "pob:build-b.xml";
  restoreAllOutside();
  selectedBuildKey.value = "pob:build-a.xml";
});

describe("accepted-outside-store", () => {
  it("aceita e mantém por build, sem afetar outra build", () => {
    expect(acceptedOutsideCount.value).toBe(0);
    acceptOutsideSkill("SkillGemShieldRaise");
    expect(isOutsideAccepted("SkillGemShieldRaise")).toBe(true);
    expect(acceptedOutsideCount.value).toBe(1);

    // Não duplica.
    acceptOutsideSkill("SkillGemShieldRaise");
    expect(acceptedOutsideCount.value).toBe(1);

    selectedBuildKey.value = "pob:build-b.xml";
    expect(isOutsideAccepted("SkillGemShieldRaise")).toBe(false);
    expect(acceptedOutsideCount.value).toBe(0);

    selectedBuildKey.value = "pob:build-a.xml";
    restoreAllOutside();
    expect(acceptedOutsideCount.value).toBe(0);
  });
});
