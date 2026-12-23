import { describe, expect, it } from "vitest";
import { upgradeTargets } from "./upgrade-search";

describe("upgrade search", () => {
  it("derives a starting search floor from a resistance gap", () => {
    expect(
      upgradeTargets(
        [
          {
            kind: "elemental-res-below-cap",
            area: "resistances",
            priority: 3,
            params: { element: "lightning", missing: 56 },
          },
        ],
        {},
      ),
    ).toEqual([
      { id: "lightning", ref: "#% total to Lightning Resistance", min: 25 },
    ]);
  });
});
