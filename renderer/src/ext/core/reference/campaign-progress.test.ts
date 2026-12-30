import { describe, expect, it } from "vitest";
import { findArea, parseCampaign, rewardKey } from "./areas";
import {
  campaignStatus,
  expMultiplier,
  matchReward,
  weaponSetPointsLine,
} from "./campaign-progress";

const JSON_DATA = JSON.stringify({
  areas: [
    {
      id: "G1_town",
      name: "Clearfell Encampment",
      act: 1,
      level: 15,
      town: true,
    },
    { id: "G1_2", name: "Clearfell", act: 1, level: 2 },
    { id: "G1_11", name: "Hunting Grounds", act: 1, level: 7 },
    { id: "G1_12", name: "Freythorn", act: 1, level: 9 },
    {
      id: "G2_3",
      name: "The Halani Gates",
      act: 2,
      level: 20,
      alias: ["G2_3a"],
    },
    { id: "G2_4_1", name: "Kedge Bay", act: 2, level: 21 },
  ],
  rewards: [
    { area: "G1_2", quest: "Beira", stats: ["+10% to Cold Resistance"] },
    {
      area: "G1_11",
      quest: "Crowbell",
      stats: ["+2 Weapon Set Passive Skill Points"],
      points: 2,
    },
    { area: "G1_12", quest: "King In The Mists", stats: ["+30 to Spirit"] },
    {
      area: "G2_4_1",
      quest: "Kabala",
      stats: ["+2 Weapon Set Passive Skill Points"],
      points: 2,
    },
    {
      area: "G2_3",
      quest: "Medallion",
      options: [
        ["30% increased Charm Charges Gained", "+1 Charm Slot"],
        ["30% increased Charm Effect Duration", "+1 Charm Slot"],
      ],
    },
  ],
});

function data() {
  const result = parseCampaign(JSON_DATA);

  if (result.isErr()) {
    throw new Error(JSON.stringify(result.error));
  }

  return result.value;
}

describe("campanha ao vivo", () => {
  it("acha a área pelo id do log, em minúsculas e pelas variantes", () => {
    expect(findArea(data(), "g1_11")?.name).toBe("Hunting Grounds");
    expect(findArea(data(), "g2_3a")?.name).toBe("The Halani Gates");
    expect(findArea(data(), "mapalpine")).toBeUndefined();
  });

  it("experiência como a janela de XP do EE2", () => {
    expect(expMultiplier(10, 10)).toBe(100);
    // Até 3 níveis acima do personagem não há perda.
    expect(expMultiplier(10, 13)).toBe(100);
    expect(expMultiplier(10, 15)).toBeLessThan(100);
    // Abaixo do personagem perde desde o primeiro nível.
    expect(expMultiplier(10, 9)).toBeLessThan(100);
    expect(expMultiplier(1, 90)).toBe(1);
  });

  it("mostra o que falta no ato e o que ficou para trás", () => {
    const campaignData = data();
    const taken = new Set([rewardKey(campaignData.rewards[0])]);
    const status = campaignStatus(
      campaignData,
      { areaId: "g1_12", areaLevel: 9, charLevel: 7 },
      taken,
    );
    expect(status?.area.name).toBe("Freythorn");
    expect(status?.gap).toBe(2);
    expect(status?.exp).toBe(100);
    expect(
      status?.pending.map((reward) => [reward.reward.quest, reward.behind]),
    ).toEqual([
      ["Crowbell", true],
      ["King In The Mists", false],
    ]);
    expect(status?.takenInAct).toBe(1);
    expect(status?.totalInAct).toBe(3);
    expect(status?.missedBefore).toBe(0);
  });

  it("na cidade nada conta como para trás; atos anteriores somam o que falta", () => {
    const campaignData = data();
    const town = campaignStatus(
      campaignData,
      { areaId: "g1_town", areaLevel: 15, charLevel: 8 },
      new Set(),
    );
    expect(town?.pending.every((reward) => !reward.behind)).toBe(true);
    const act2 = campaignStatus(
      campaignData,
      { areaId: "g2_3a", areaLevel: 20, charLevel: 20 },
      new Set(),
    );
    expect(act2?.area.act).toBe(2);
    expect(act2?.missedBefore).toBe(3);
    expect(act2?.pending.map((reward) => reward.reward.quest)).toEqual([
      "Medallion",
      "Kabala",
    ]);
  });

  it("fora da campanha não há status", () => {
    expect(
      campaignStatus(
        data(),
        { areaId: "hideout", areaLevel: 1, charLevel: 1 },
        new Set(),
      ),
    ).toBeUndefined();
  });

  it("liga o bônus do log à recompensa", () => {
    const campaignData = data();
    expect(
      matchReward(campaignData, "+10% to Cold Resistance.", {}, new Set())
        ?.quest,
    ).toBe("Beira");
    // Uma opção da escolha também conta.
    expect(
      matchReward(
        campaignData,
        "30% increased Charm Effect Duration",
        {},
        new Set(),
      )?.quest,
    ).toBe("Medallion");
    expect(
      matchReward(campaignData, "+1 to Level of all Skills", {}, new Set()),
    ).toBe(undefined);
  });

  it("pontos repetidos ficam com a área atual ou com o ato atual", () => {
    const campaignData = data();
    const line = weaponSetPointsLine(2);
    expect(matchReward(campaignData, line, {}, new Set())).toBeUndefined();
    expect(
      matchReward(campaignData, line, { areaId: "g2_4_1" }, new Set())?.quest,
    ).toBe("Kabala");
    expect(
      matchReward(campaignData, line, { areaId: "g1_12" }, new Set())?.quest,
    ).toBe("Crowbell");
    // Já pega, a outra sobra sozinha.
    const taken = new Set([rewardKey(campaignData.rewards[1])]);
    expect(matchReward(campaignData, line, {}, taken)?.quest).toBe("Kabala");
  });
});
