import { readFixture } from "../../test-support/fixtures";
import { gemIdFromMetadataPath, parseBuildPlan } from "./parse-build-plan";
import { slotRecommendations } from "./slot-priorities";

const MAXROLL_LICH = "build-plans/maxroll/minion-army-lich.build.json";

describe("parseBuildPlan", () => {
  describe("arquivo real do Maxroll", () => {
    const plan = parseBuildPlan(readFixture(MAXROLL_LICH))._unsafeUnwrap();

    it("lê os dados gerais do guia", () => {
      expect(plan.name).toBe(
        "Minion Army Lich Leveling and Endgame - Campaign",
      );
      expect(plan.author).toBe("helmbreaker");
      expect(plan.link).toBe("https://maxroll.gg/poe2/planner/56dw80q4");
      expect(plan.ascendancyId).toBe("Witch3");
      expect(plan.descriptionText).toContain("<rgb(27, 162, 155)>{Unearth}");
    });

    it("mantém as passivas na ordem de alocação, com a faixa de nível", () => {
      expect(plan.passives).toHaveLength(106);
      expect(plan.passives[0]).toMatchObject({
        nodeId: "spells18",
        levels: { min: 1, max: 100 },
      });
      expect(plan.passives.at(-1)?.nodeId).toBe("energy_shield38");
    });

    it("normaliza o id das gemas, que vem com prefixos Gem/ e Gems/", () => {
      const all = plan.gems.flatMap((g) => [g, ...g.supports]);
      const prefixes = new Set(
        all.map((g) => g.metadataPath.slice(0, -g.gemId.length)),
      );
      expect(prefixes).toEqual(
        new Set(["Metadata/Items/Gem/", "Metadata/Items/Gems/"]),
      );
      expect(all.every((g) => !g.gemId.includes("/"))).toBe(true);
      expect(
        plan.gems.filter((g) => g.gemId === "SkillGemUnearth"),
      ).toHaveLength(6);
    });

    it("lê os supports de cada gema", () => {
      const volcano = plan.gems.find(
        (g) => g.gemId === "SkillGemVolcano" && g.levels.min === 1,
      );
      expect(volcano?.supports.map((s) => s.gemId)).toEqual([
        "SupportGemOverabundance",
        "SupportGemFireInfusion",
      ]);
    });

    it("lê os slots, incluindo únicos, troca de arma, frascos e charms", () => {
      const ids = plan.slots.map((s) => s.inventoryId);
      expect(ids).toEqual(
        expect.arrayContaining([
          "Helm1",
          "Weapon2",
          "Offhand2",
          "Flask1",
          "Trinket1",
        ]),
      );
      expect(
        plan.slots.find((s) => s.inventoryId === "Boots1")?.uniqueName,
      ).toBe("Bones of Ullr");
      const charms = plan.slots.filter((s) => s.inventoryId === "Trinket1");
      expect(charms.map((c) => c.x).sort()).toEqual([2, 3, 4]);
    });
  });

  it("preserva a única do peito mesmo em um guia sem notas para o slot", () => {
    const plan = parseBuildPlan(readFixture(MAXROLL_LICH))._unsafeUnwrap();
    const body = plan.slots.find(
      (slot) => slot.uniqueName === "Enfolding Dawn",
    )!;
    const slots = slotRecommendations(
      { ...plan, slots: [{ ...body, noteText: undefined }] },
      body.levels.min,
    );
    expect(slots.body?.uniqueName).toBe("Enfolding Dawn");
  });

  describe("tolerância", () => {
    it("aceita listas ausentes e ignora campos desconhecidos", () => {
      const plan = parseBuildPlan(
        JSON.stringify({ name: "Mínimo", campo_novo: 42 }),
      )._unsafeUnwrap();
      expect(plan).toEqual({
        name: "Mínimo",
        author: undefined,
        link: undefined,
        descriptionText: undefined,
        ascendancyId: undefined,
        passives: [],
        gems: [],
        slots: [],
      });
    });
  });

  describe("erros", () => {
    it("JSON inválido", () => {
      const error = parseBuildPlan("{ não é json")._unsafeUnwrapErr();
      expect(error.kind).toBe("invalid-json");
    });

    it("raiz que não é objeto", () => {
      expect(parseBuildPlan("[]")._unsafeUnwrapErr()).toEqual({
        kind: "invalid-field",
        path: "$",
        expected: "object",
      });
    });

    it("nome ausente", () => {
      expect(parseBuildPlan("{}")._unsafeUnwrapErr()).toEqual({
        kind: "invalid-field",
        path: "$.name",
        expected: "string",
      });
    });

    it("faixa de nível malformada aponta o caminho exato", () => {
      const json = JSON.stringify({
        name: "x",
        skills: [
          {
            id: "Metadata/Items/Gems/SkillGemVolcano",
            level_interval: [1, 8],
            support_skills: [{ id: "a", level_interval: [9, 2] }],
          },
        ],
      });
      expect(parseBuildPlan(json)._unsafeUnwrapErr()).toEqual({
        kind: "invalid-field",
        path: "$.skills[0].support_skills[0].level_interval",
        expected: "min <= max",
      });
    });
  });
});

describe("gemIdFromMetadataPath", () => {
  it.each([
    ["Metadata/Items/Gems/SkillGemVolcano", "SkillGemVolcano"],
    ["Metadata/Items/Gem/SupportGemLastGasp", "SupportGemLastGasp"],
    ["SkillGemSemCaminho", "SkillGemSemCaminho"],
  ])("%s → %s", (path, expected) => {
    expect(gemIdFromMetadataPath(path)).toBe(expected);
  });
});
