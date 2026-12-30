import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumber,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/** Uma área da campanha (public/ext-data/reference/areas.json). */
export interface CampaignArea {
  id: string;
  /** Nome em inglês: os dados do EE2 não trazem nomes de área. */
  name: string;
  act: number;
  level: number;
  town: boolean;
  waypoint: boolean;
  /** Ids de variantes da mesma área (o log do jogo escreve o id em que o jogador entrou). */
  alias: string[];
}

/** Recompensa permanente de uma missão, em inglês. */
export interface QuestReward {
  area: string;
  quest: string;
  /** Linhas que a missão dá. */
  stats: string[];
  /** Quando a missão deixa escolher: cada opção com as suas linhas. */
  options: string[][];
  /** Pontos de passiva que a missão dá. */
  points: number;
}

export interface CampaignData {
  areas: CampaignArea[];
  rewards: QuestReward[];
}

function strings(raw: unknown, path: string): string[] {
  if (!Array.isArray(raw) || raw.some((value) => typeof value !== "string")) {
    throw new FieldError(path, "string[]");
  }

  return raw as string[];
}

export function parseCampaign(
  json: string,
): Result<CampaignData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.areas)) {
      throw new FieldError("$.areas", "array");
    }

    const areas = root.areas.map((left, i): CampaignArea => {
      const path = `$.areas[${i}]`;
      const obj = asObject(left, path);
      return {
        id: requiredString(obj, "id", path),
        name: requiredString(obj, "name", path),
        act: requiredNumber(obj, "act", path),
        level: requiredNumber(obj, "level", path),
        town: obj.town === true,
        waypoint: obj.waypoint === true,
        alias:
          obj.alias === undefined ? [] : strings(obj.alias, `${path}.alias`),
      };
    });
    const rewards = optionalArray(root, "rewards", "$").map(
      (result, i): QuestReward => {
        const path = `$.rewards[${i}]`;
        const obj = asObject(result, path);
        return {
          area: requiredString(obj, "area", path),
          quest: requiredString(obj, "quest", path),
          stats:
            obj.stats === undefined ? [] : strings(obj.stats, `${path}.stats`),
          options: optionalArray(obj, "options", path).map((other, index) =>
            strings(other, `${path}.options[${index}]`),
          ),
          points: optionalNumber(obj, "points", path) ?? 0,
        };
      },
    );
    return { areas, rewards };
  });
}

export interface ActView {
  act: number;
  areas: { area: CampaignArea; rewards: QuestReward[] }[];
  /** Nível da primeira e da última área que não é cidade. */
  levels: [number, number];
}

/** Áreas por ato, na ordem dos dados, com as recompensas de cada uma. */
export function campaignByAct(
  data: CampaignData,
  onlyRewards = false,
): ActView[] {
  const rewardsOf = new Map<string, QuestReward[]>();

  for (const reward of data.rewards) {
    rewardsOf.set(reward.area, [...(rewardsOf.get(reward.area) ?? []), reward]);
  }

  const acts = new Map<number, ActView>();

  for (const area of data.areas) {
    const rewards = rewardsOf.get(area.id) ?? [];
    let view = acts.get(area.act);

    if (!view) {
      view = { act: area.act, areas: [], levels: [Infinity, -Infinity] };
      acts.set(area.act, view);
    }

    if (!area.town) {
      view.levels = [
        Math.min(view.levels[0], area.level),
        Math.max(view.levels[1], area.level),
      ];
    }

    if (onlyRewards && !rewards.length) {
      continue;
    }

    view.areas.push({ area, rewards });
  }

  return [...acts.values()]
    .filter((act) => act.areas.length)
    .sort((left, right) => left.act - right.act);
}

/** Soma dos pontos de passiva que as missões dão na campanha. */
export function totalQuestPoints(data: CampaignData): number {
  return data.rewards.reduce((sum, reward) => sum + reward.points, 0);
}

/** A área de um id do log do jogo (que vem em minúsculas), contando as variantes. */
export function findArea(
  data: CampaignData,
  zone: string,
): CampaignArea | undefined {
  const id = zone.toLowerCase();
  return data.areas.find(
    (area) =>
      area.id.toLowerCase() === id ||
      area.alias.some((alia) => alia.toLowerCase() === id),
  );
}

/** Chave estável de uma recompensa, para guardar se já foi pega. */
export function rewardKey(reward: QuestReward): string {
  return `${reward.area}:${reward.quest}`;
}

export type Resting = "town" | "hideout";

/** O id da área, como o log escreve, diz se é cidade ou refúgio. */
export function restingPlace(zone: string): Resting | undefined {
  if (/hideout/i.test(zone)) {
    return "hideout";
  }

  return /town/i.test(zone) ? "town" : undefined;
}
