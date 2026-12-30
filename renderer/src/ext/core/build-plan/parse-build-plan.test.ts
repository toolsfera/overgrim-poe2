import { readFixture } from "../../test-support/fixtures";
import { gemIdFromMetadataPath, parseBuildPlan } from "./parse-build-plan";
import { slotRecommendations } from "./slot-priorities";

const MINIONS = "build-plans/synthetic-minions.build.json";

describe("parseBuildPlan", () => {
  describe("guia completo", () => {
    const plan = parseBuildPlan(readFixture(MINIONS))._unsafeUnwrap();

    it("lê os dados gerais do guia", () => {
      expect(plan.name).toBe("Guia de exemplo: lacaios");
      expect(plan.author).toBe("Overgrim");
      expect(plan.link).toBe("https://example.com/guia-de-exemplo");
      expect(plan.ascendancyId).toBe("Witch3");
      expect(plan.descriptionText).toContain("<rgb(27, 162, 155)>{Unearth}");
    });

    it("mantém as passivas na ordem de alocação, com a faixa de nível", () => {
      expect(plan.passives).toHaveLength(7);
      expect(plan.passives[0]).toMatchObject({
        nodeId: "spells18",
        levels: { min: 1, max: 100 },
      });
      expect(plan.passives.at(-1)?.nodeId).toBe("energy_shield38");
    });

    it("normaliza o id das gemas, que vem com prefixos Gem/ e Gems/", () => {
      const all = plan.gems.flatMap((gem) => [gem, ...gem.supports]);
      const prefixes = new Set(
        all.map((support) =>
          support.metadataPath.slice(0, -support.gemId.length),
        ),
      );
      expect(prefixes).toEqual(
        new Set(["Metadata/Items/Gem/", "Metadata/Items/Gems/"]),
      );
      expect(all.every((support) => !support.gemId.includes("/"))).toBe(true);
      expect(
        plan.gems.filter((gem) => gem.gemId === "SkillGemUnearth"),
      ).toHaveLength(3);
    });

    it("lê os supports de cada gema", () => {
      const volcano = plan.gems.find(
        (gem) => gem.gemId === "SkillGemVolcano" && gem.levels.min === 1,
      );
      expect(volcano?.supports.map((support) => support.gemId)).toEqual([
        "SupportGemOverabundance",
        "SupportGemFireInfusion",
      ]);
    });

    it("lê os slots, incluindo únicos, troca de arma, frascos e charms", () => {
      const ids = plan.slots.map((slot) => slot.inventoryId);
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
        plan.slots.find((slot) => slot.inventoryId === "Boots1")?.uniqueName,
      ).toBe("Bones of Ullr");
      const charms = plan.slots.filter(
        (slot) => slot.inventoryId === "Trinket1",
      );
      expect(charms.map((charm) => charm.x).sort()).toEqual([2, 3, 4]);
    });
  });

  it("preserva a única do peito mesmo em um guia sem notas para o slot", () => {
    const plan = parseBuildPlan(readFixture(MINIONS))._unsafeUnwrap();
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
