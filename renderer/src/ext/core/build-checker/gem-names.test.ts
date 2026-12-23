import { readPublicFile } from "../../test-support/fixtures";
import { gemDisplayName, setGemNames } from "./gem-names";

afterEach(() => setGemNames({}));

it("sem a tabela, monta o nome a partir do id", () => {
  expect(gemDisplayName("SkillGemRaiseZombie")).toBe("Raise Zombie");
  expect(gemDisplayName("SupportGemBrutalityTwo")).toBe("Brutality II");
  expect(gemDisplayName("SupportGemFeedingFrenzyThree")).toBe(
    "Feeding Frenzy III",
  );
  expect(gemDisplayName("SkillGemSkeletalWarriorWeaponSkill")).toBe(
    "Skeletal Warrior",
  );
});

it("com a tabela do jogo, usa o nome de verdade", () => {
  setGemNames(
    JSON.parse(readPublicFile("ext-data/reference/gem-names.json")) as Record<
      string,
      string
    >,
  );
  expect(gemDisplayName("SupportGemMartialTempo")).toBe("Rapid Attacks I");
  expect(gemDisplayName("SupportGemFireInfusion")).toBe("Fire Attunement");
  expect(gemDisplayName("SkillGemRaiseZombie")).toBe("Raise Zombie");
  expect(gemDisplayName("SkillGemSummonSpectre")).toBe("Spectre");
  expect(gemDisplayName("SkillGemSkeletalWarrior")).toBe("Skeletal Sniper");
});
