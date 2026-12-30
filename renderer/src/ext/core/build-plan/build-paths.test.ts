import { describe, expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import { canSupport } from "../reference/gem-support";
import { gemToCut, parseGems } from "../reference/gems";
import { parseBuildPaths, stageChanges, stageIndexAt } from "./build-paths";
import { parseBuildTemplates } from "./build-templates";
import { parsePassiveTree } from "./passive-tree";

const paths = parseBuildPaths(
  readPublicFile("ext-data/build-checker/paths.json"),
)._unsafeUnwrap();
const gems = new Map(
  parseGems(readPublicFile("ext-data/reference/gems.json"))
    ._unsafeUnwrap()
    .map((gem) => [gem.name, gem]),
);
const tree = parsePassiveTree(
  readPublicFile("ext-data/reference/passives.json"),
)._unsafeUnwrap();

/** Nível de personagem que cada nível de gema bruta pede. */
const GEM_LEVELS = [
  1, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90,
];

describe("caminho por tipo de build", () => {
  it("todo modelo tem um caminho, do nível 1 em diante", () => {
    const templates = parseBuildTemplates(
      readPublicFile("ext-data/build-checker/templates.json"),
    )._unsafeUnwrap();
    expect(Object.keys(paths)).toEqual(templates.map((t) => t.id));

    for (const { stages } of Object.values(paths)) {
      const from = stages.map((stage) => stage.from);
      expect(from[0]).toBe(1);
      expect(from).toEqual([...from].sort((left, right) => left - right));
      expect(stages.every((stage) => stage.skills.length)).toBe(true);
    }
  });

  it("só usa gemas que existem, já abertas no nível, com suportes que cabem", () => {
    const wrong: string[] = [];

    for (const [id, { stages }] of Object.entries(paths)) {
      for (const { from, skills } of stages) {
        expect(skills[0].supports.length, `${id} ${from}`).toBeGreaterThan(0);

        for (const { name, supports } of skills) {
          const skill = gems.get(name);

          if (!skill || GEM_LEVELS[skill.tier - 1] > from) {
            wrong.push(`${id} ${from}: ${name}`);
          }

          for (const support of supports) {
            const gem = gems.get(support.name);

            if (!gem || !skill || !canSupport(gem, skill)) {
              wrong.push(`${id} ${from}: ${name} + ${support.name}`);
            } else {
              expect(gemToCut(support.name)).toBeTruthy();
            }
          }
        }
      }
    }

    expect(wrong).toEqual([]);
  });

  it("os notáveis existem na árvore e há sugestão para toda classe do tipo", () => {
    for (const [id, { passives, ascendancies }] of Object.entries(paths)) {
      expect(ascendancies.length, id).toBeGreaterThan(0);

      for (const { notable, className } of ascendancies) {
        expect(tree.byId.get(notable.id)?.notable, notable.id).toBe(true);
        expect(
          passives[className]?.length,
          `${id} ${className}`,
        ).toBeGreaterThan(0);
      }

      for (const { id: node } of Object.values(passives).flat()) {
        expect(tree.byId.get(node)?.notable, node).toBe(true);
      }
    }
  });

  it("acha a etapa do nível e o que muda na seguinte", () => {
    const stage = (from: number, ...skills: Array<[string, string[]]>) => ({
      from,
      skills: skills.map(([name, supports]) => ({
        name,
        supports: supports.map((support) => ({ name: support, gain: 1 })),
      })),
    });
    const left = stage(1, ["Spark", ["Unleash"]], ["Frost Bomb", []]);
    const right = stage(14, ["Spark", ["Unleash", "Pierce I"]], ["Arc", []]);
    expect(
      [1, 13, 14, 100].map((value) => stageIndexAt([left, right], value)),
    ).toEqual([0, 0, 1, 1]);
    expect(stageChanges(left, right)).toEqual({
      enter: ["Arc"],
      leave: ["Frost Bomb"],
      supports: ["Pierce I"],
    });
  });
});
