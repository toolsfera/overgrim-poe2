import type { BaseItem } from "../reference/bases";
import {
  highlightVariants,
  readHighlightSuggestions,
} from "./build-suggestions";

it("offers equipable bases of the same profile, including for a magic equipped item", () => {
  const current: BaseItem = {
    name: "Iron Cuirass",
    type: "Body Armour",
    subType: "Armour",
    level: 12,
    str: 20,
    dex: 0,
    int: 0,
    sockets: 0,
    implicits: [],
    damage: [],
    stats: { armour: 50 },
    chargesUsed: null,
    buffs: [],
  };
  const available = { ...current, name: "Steel Cuirass", level: 20 };
  const differentProfile = {
    ...available,
    name: "Spell Vest",
    subType: "Energy Shield",
  };
  const highLevel = { ...available, name: "High Cuirass", level: 60 };
  const highStrength = { ...available, name: "Heavy Cuirass", str: 90 };
  const variants = highlightVariants(
    {
      level: 30,
      stats: { strength: 40 },
      skills: [],
      items: [
        {
          slot: "body",
          rarity: "magic",
          baseType: "Hard Iron Cuirass of Iron",
        },
      ],
    },
    [current, available, differentProfile, highLevel, highStrength],
    [],
  );
  expect(variants).toEqual([available]);
});

it("accepts AI explanations only for candidates offered by the app", () => {
  const result = readHighlightSuggestions(
    JSON.stringify({
      summary: "",
      cards: [
        {
          kind: "tip",
          item: "Alloy Crossbow",
          detail: "Matches your weapon class.",
        },
        { kind: "tip", item: "Imaginary Crossbow", detail: "Made-up base" },
        { kind: "tip", item: "Alloy Crossbow", detail: "Duplicate." },
      ],
    }),
    new Set(["Alloy Crossbow"]),
  );
  expect([...result]).toEqual([
    ["Alloy Crossbow", "Matches your weapon class."],
  ]);
});
