import { describe, expect, it } from "vitest";
import { grantsSkill } from "./skill-base";

describe("grantsSkill", () => {
  it("reconhece bases com habilidade implícita", () => {
    expect(grantsSkill({ tags: ["physical_implicit_skill"] })).toBe(true);
    expect(grantsSkill({ tags: [] })).toBe(false);
    expect(grantsSkill(undefined)).toBe(false);
  });
});
