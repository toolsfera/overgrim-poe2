import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { campaignByAct, parseCampaign, rewardKey } from "./areas";
import { campaignStatus, matchReward } from "./campaign-progress";
import { nextCampaignStop } from "./campaign-route";

const generated = readFileSync(
  new URL("../../../../public/ext-data/reference/areas.json", import.meta.url),
  "utf8",
);
const data = parseCampaign(generated)._unsafeUnwrap();

function status(areaId: string, taken = new Set<string>()) {
  return campaignStatus(data, { areaId, areaLevel: 60, charLevel: 60 }, taken)!;
}

describe("campanha 1.0", () => {
  it("inclui as recompensas finais e remove as áreas internas da lista pública", () => {
    const acts = campaignByAct(data, true);
    expect(acts.map(({ act }) => act)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(data.areas.some((area) => area.name.startsWith("[DNT"))).toBe(false);
    expect(status("G5_3_1").pending.map(({ reward }) => reward.quest)).toEqual([
      "Restoring the Supply",
      "Dear Veronica",
      "Gemcrust Skull",
      "Pleasure and Pain",
    ]);
    expect(
      status("g_endgame_town").pending.map(({ reward }) => reward.quest),
    ).toEqual(["Oriana, the Fractured", "The Edge of Oblivion"]);
    expect(
      matchReward(
        data,
        "+5% increased Maximum Life",
        { areaId: "G5_3_1" },
        new Set(),
      )?.quest,
    ).toBe("Restoring the Supply");
    expect(
      matchReward(
        data,
        "+2 Weapon Set Passive Skill Points",
        { areaId: "G_Endgame_Town" },
        new Set(),
      )?.quest,
    ).toBe("The Edge of Oblivion");
  });

  it("aponta o próximo trecho verificado e conserva a recompensa pendente da área", () => {
    const current = status("G5_3_1");
    const stop = nextCampaignStop(data, current)!;
    expect(stop.reason).toBe("route");
    expect(stop.area.id).toBe("G5_5");
    expect(stop.rewards.map(({ reward }) => reward.quest)).toEqual([
      "Restoring the Supply",
    ]);
    const taken = new Set([rewardKey(stop.rewards[0].reward)]);
    expect(nextCampaignStop(data, status("G5_3_1", taken))?.rewards).toEqual(
      [],
    );
  });

  it("explica a bifurcação dos sonhos em vez de impor uma ordem", () => {
    const stop = nextCampaignStop(data, status("G6_1"));
    expect(stop).toMatchObject({
      reason: "objective",
      note: "dreams",
      area: { id: "G6_1" },
    });
    expect(nextCampaignStop(data, status("G6_6_2"))).toMatchObject({
      note: "refuge",
      area: { id: "G_Endgame_Town" },
      rewards: [{ reward: { quest: "The Edge of Oblivion" } }],
    });
  });
});
