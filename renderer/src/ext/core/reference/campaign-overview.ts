import {
  findArea,
  rewardKey,
  type CampaignArea,
  type CampaignData,
  type QuestReward,
} from "./areas";

export interface Progress {
  done: number;
  total: number;
}

export interface CampaignOverview {
  /** Área em que o personagem está ou esteve por último na campanha. */
  here?: CampaignArea;
  rewards: Progress;
  /** Pontos de passiva de conjunto de armas. */
  points: Progress;
  spirit: Progress;
  /** Bônus permanentes por ato. */
  byAct: Map<number, Progress>;
  /** Bônus de áreas por onde o personagem já passou e que não estão marcados. */
  behind: { area: CampaignArea; reward: QuestReward }[];
}

const spiritOf = (reward: QuestReward) =>
  reward.stats.reduce(
    (sum, line) => sum + Number(/^\+(\d+) to Spirit$/.exec(line)?.[1] ?? 0),
    0,
  );

/** O resumo da campanha inteira para um personagem. */
export function campaignOverview(
  data: CampaignData,
  taken: ReadonlySet<string>,
  areaId: string,
): CampaignOverview {
  const here = areaId ? findArea(data, areaId) : undefined;
  const areas = new Map(data.areas.map((area) => [area.id, area]));
  const order = new Map(data.areas.map((area, i) => [area.id, i]));
  const progress = (value: (reward: QuestReward) => number, act?: number) => {
    const result: Progress = { done: 0, total: 0 };

    for (const reward of data.rewards) {
      if (act !== undefined && areas.get(reward.area)?.act !== act) {
        continue;
      }

      result.total += value(reward);

      if (taken.has(rewardKey(reward))) {
        result.done += value(reward);
      }
    }

    return result;
  };
  const passed = (area: CampaignArea) =>
    !!here &&
    (area.act < here.act ||
      // Na cidade não dá para saber até onde o personagem foi no ato.
      (area.act === here.act && !here.town && area.level < here.level));

  return {
    here,
    rewards: progress(() => 1),
    points: progress((reward) => reward.points),
    spirit: progress(spiritOf),
    byAct: new Map(
      [...new Set(data.areas.map((area) => area.act))].map((act) => [
        act,
        progress(() => 1, act),
      ]),
    ),
    behind: data.rewards
      .flatMap((reward) => {
        const area = areas.get(reward.area);
        return area && passed(area) && !taken.has(rewardKey(reward))
          ? [{ area, reward }]
          : [];
      })
      .sort(
        (left, right) =>
          (order.get(left.area.id) ?? 0) - (order.get(right.area.id) ?? 0),
      ),
  };
}
