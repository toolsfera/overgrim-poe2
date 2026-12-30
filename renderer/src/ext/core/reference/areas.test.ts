import { describe, expect, it } from "vitest";
import {
  campaignByAct,
  parseCampaign,
  restingPlace,
  totalQuestPoints,
} from "./areas";

const JSON_DATA = JSON.stringify({
  areas: [
    {
      id: "G1_town",
      name: "Clearfell Encampment",
      act: 1,
      level: 15,
      town: true,
      waypoint: true,
    },
    { id: "G1_1", name: "The Riverbank", act: 1, level: 1 },
    { id: "G1_2", name: "Clearfell", act: 1, level: 2, waypoint: true },
    { id: "G2_1", name: "Vastiri Outskirts", act: 2, level: 16 },
  ],
  rewards: [
    { area: "G1_2", quest: "Beira", stats: ["+10% to Cold Resistance"] },
    {
      area: "G2_1",
      quest: "Kabala",
      stats: ["+2 Weapon Set Passive Skill Points"],
      points: 2,
    },
    {
      area: "G2_1",
      quest: "Medallion",
      options: [["+1 Charm Slot"], ["+5 to Dexterity"]],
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

describe("campanha", () => {
  it("agrupa por ato com as recompensas e a faixa de nível", () => {
    const acts = campaignByAct(data());
    expect(acts.map((act) => act.act)).toEqual([1, 2]);
    expect(acts[0].levels).toEqual([1, 2]);
    expect(acts[0].areas[0].area.town).toBe(true);
    expect(acts[0].areas[2].rewards[0].quest).toBe("Beira");
    expect(acts[1].areas[0].rewards.map((reward) => reward.quest)).toEqual([
      "Kabala",
      "Medallion",
    ]);
    expect(acts[1].areas[0].rewards[1].options).toHaveLength(2);
  });

  it("pode mostrar só as áreas com recompensa", () => {
    const acts = campaignByAct(data(), true);
    expect(
      acts.flatMap((act) => act.areas.map((area) => area.area.id)),
    ).toEqual(["G1_2", "G2_1"]);
    // A faixa de nível continua sendo a do ato todo.
    expect(acts[0].levels).toEqual([1, 2]);
  });

  it("soma os pontos de passiva", () => {
    expect(totalQuestPoints(data())).toBe(2);
  });

  it("aponta o campo errado", () => {
    const result = parseCampaign(JSON.stringify({ areas: [{ id: "x" }] }));
    expect(result.isErr() && result.error).toMatchObject({
      path: "$.areas[0].name",
    });
  });

  it("sabe que na cidade e no refúgio não há combate", () => {
    expect(restingPlace("g3_town")).toBe("town");
    expect(restingPlace("HideoutFelled")).toBe("hideout");
    expect(restingPlace("g3_11")).toBeUndefined();
  });
});
