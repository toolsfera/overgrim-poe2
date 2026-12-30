import { describe, expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import { parseBuildTemplates } from "./build-templates";
import { priorityFor, pseudoKind, statTemplate } from "./slot-priorities";

const templates = parseBuildTemplates(
  readPublicFile("ext-data/build-checker/templates.json"),
)._unsafeUnwrap();

interface ModTiers {
  bases: Record<string, { type: string; tags: string[] }>;
  mods: Array<{ text: string; weightKey: string[]; weightVal: number[] }>;
}
const { bases, mods } = JSON.parse(
  readPublicFile("ext-data/crafting/mod-tiers.json"),
) as ModTiers;

const TYPES: Record<string, string[]> = {
  "helmet": ["Helmet"],
  "body": ["Body Armour"],
  "gloves": ["Gloves"],
  "boots": ["Boots"],
  "belt": ["Belt"],
  "ring": ["Ring"],
  "amulet": ["Amulet"],
  "shield": ["Shield"],
  "focus": ["Focus"],
  "quiver": ["Quiver"],
  "weapon-caster": ["Wand", "Staff", "Sceptre"],
  "weapon-martial": [
    "Bow",
    "Crossbow",
    "Spear",
    "One Hand Mace",
    "Two Hand Mace",
  ],
};

/** Textos dos mods que podem sair em alguma base deste tipo. */
function modsOf(slot: string): string[] {
  const kinds = Object.values(bases).filter((base) =>
    TYPES[slot].includes(base.type),
  );
  const tagSets = [...new Set(kinds.map((kind) => kind.tags.join()))].map(
    (tags) => new Set(tags.split(",")),
  );
  return (
    mods
      .filter((mod) =>
        tagSets.some((tags) => {
          // Como no jogo: vale o peso da primeira tag que a base tem.
          const index = mod.weightKey.findIndex((key) => tags.has(key));
          return index >= 0 && mod.weightVal[index] > 0;
        }),
      )
      // O app lê os stats sem o "+", também no meio da frase.
      .flatMap((mod) => mod.text.replaceAll("+", "").split("\n"))
  );
}

const refs = new Set(
  [...readPublicFile("data/en/stats.ndjson").matchAll(/"ref": "([^"]+)"/g)].map(
    ([, ref]) => statTemplate(ref).toLowerCase(),
  ),
);

describe("modelos de build", () => {
  it("têm id único, nome nos dois idiomas e peças conhecidas", () => {
    expect(templates.length).toBeGreaterThan(0);
    expect(new Set(templates.map((template) => template.id)).size).toBe(
      templates.length,
    );

    for (const template of templates) {
      expect(template.name.pt && template.name.en).toBeTruthy();
      expect(Object.keys(TYPES)).toEqual(
        expect.arrayContaining(Object.keys(template.slots)),
      );
    }
  });

  it("só pedem mods que o jogo põe naquela peça e que o app reconhece", () => {
    const wrong: string[] = [];
    const bySlot = new Map(Object.keys(TYPES).map((key) => [key, modsOf(key)]));

    for (const { id, slots } of templates) {
      for (const [slot, priorities] of Object.entries(slots)) {
        for (const priority of priorities) {
          const rolls = bySlot
            .get(slot)!
            .some((text) => priorityFor(text, [priority]));
          const known =
            pseudoKind(priority) !== undefined ||
            refs.has(priority.template.toLowerCase());

          if (!rolls || !known) {
            wrong.push(`${id} ${slot}: ${priority.text} ${rolls} ${known}`);
          }
        }
      }
    }

    expect(wrong).toEqual([]);
  });

  it("recusa um mod que não é texto", () => {
    const bad = `{"templates":[{"id":"a","name":{"pt":"A","en":"A"},"slots":{"ring":[1]}}]}`;
    expect(parseBuildTemplates(bad).isErr()).toBe(true);
  });
});
