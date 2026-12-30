import { describe, expect, it } from "vitest";
import {
  activeSwaps,
  applySwaps,
  supportsSignature,
  type DoneSwap,
} from "./gem-swaps";
import type { CharacterSnapshot, SnapshotGem } from "./types";

const gem = (gemId: string, isSupport = true): SnapshotGem => ({
  gemId,
  name: gemId,
  level: 1,
  quality: 0,
  isSupport,
  enabled: true,
});
const character = {
  level: 48,
  stats: {},
  items: [],
  skills: [{ enabled: true, gems: [gem("Wolf", false), gem("A"), gem("B")] }],
} as CharacterSnapshot;
const swap: DoneSwap = {
  skill: "Wolf",
  take: "A",
  put: { id: "C", name: "C" },
  at: 100,
  pob: supportsSignature(character.skills, "Wolf"),
};
const names = (snapshot: CharacterSnapshot) =>
  snapshot.skills[0].gems.map((gem) => gem.name);

describe("trocas marcadas como feitas", () => {
  it("a gema nova entra no lugar da antiga, sem mexer no original", () => {
    expect(names(applySwaps(character, [swap]))).toEqual(["Wolf", "C", "B"]);
    expect(
      names(applySwaps(character, [{ ...swap, take: undefined }])),
    ).toEqual(["Wolf", "A", "B", "C"]);
    expect(names(applySwaps(character, [{ ...swap, put: undefined }]))).toEqual(
      ["Wolf", "B"],
    );
    expect(names(character)).toEqual(["Wolf", "A", "B"]);
  });

  it("dado novo do PoB derruba a marca, mesmo que ele ainda tenha a gema antiga", () => {
    expect(activeSwaps([swap], character.skills, 50)).toEqual([swap]);
    expect(activeSwaps([swap], character.skills, 150)).toEqual([]);
    const other = applySwaps(character, [swap]);
    expect(activeSwaps([swap], other.skills, 50)).toEqual([]);
  });

  it("várias trocas na mesma habilidade se somam", () => {
    const second = { ...swap, take: "B", put: { id: "D", name: "D" } };
    expect(names(applySwaps(character, [swap, second]))).toEqual([
      "Wolf",
      "C",
      "D",
    ]);
  });
});
