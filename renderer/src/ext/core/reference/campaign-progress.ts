import {
  findArea,
  rewardKey,
  type CampaignArea,
  type CampaignData,
  type QuestReward,
} from "./areas";

/**
 * Quanto da experiência o personagem ganha numa área, de 1 a 100 (%).
 * Mesma conta da janela de XP do EE2 (src/web/leveling/WidgetXpTracker.vue): a faixa segura
 * acima do nível do personagem é 3 + nível/16; abaixo dele não há faixa.
 */
export function expMultiplier(charLevel: number, areaLevel: number): number {
  const safeZone = areaLevel > charLevel ? Math.floor(charLevel / 16) + 3 : 0;
  const diff = Math.max(Math.abs(areaLevel - charLevel) - safeZone, 0);
  const multi = Math.max(
    0.01,
    ((charLevel + 5) / (charLevel + 5 + diff ** 2.5)) ** 1.3,
  );
  return 100 * multi;
}

export interface PendingReward {
  reward: QuestReward;
  area: CampaignArea;
  /** A área já ficou para trás (nível menor que o da área atual): talvez tenha passado batido. */
  behind: boolean;
}

export interface CampaignStatus {
  area: CampaignArea;
  /** Nível da área menos o do personagem. */
  gap: number;
  /** Experiência ganha na área, em %. */
  exp: number;
  /** Recompensas do ato atual que faltam, na ordem do guia. */
  pending: PendingReward[];
  takenInAct: number;
  totalInAct: number;
  /** Recompensas de atos anteriores que não foram marcadas. */
  missedBefore: number;
}

export interface CampaignPosition {
  /** Id da última área da campanha em que o personagem entrou. */
  areaId: string;
  /** Nível da área como o log escreveu (no lugar do nível dos dados, que pode mudar). */
  areaLevel: number;
  charLevel: number;
}

/** Onde o personagem está na campanha e o que falta pegar no ato. */
export function campaignStatus(
  data: CampaignData,
  position: CampaignPosition,
  taken: ReadonlySet<string>,
): CampaignStatus | undefined {
  const area = findArea(data, position.areaId);

  if (!area) {
    return undefined;
  }

  const areaOf = new Map(data.areas.map((area) => [area.id, area]));
  const order = new Map(data.areas.map((left, i) => [left.id, i]));
  const inAct: PendingReward[] = [];
  let missedBefore = 0;
  let takenInAct = 0;

  for (const reward of data.rewards) {
    const rewardArea = areaOf.get(reward.area);

    if (!rewardArea) {
      continue;
    }

    const isTaken = taken.has(rewardKey(reward));

    if (rewardArea.act < area.act) {
      if (!isTaken) {
        missedBefore++;
      }

      continue;
    }

    if (rewardArea.act !== area.act) {
      continue;
    }

    if (isTaken) {
      takenInAct++;
      continue;
    }

    inAct.push({
      reward,
      area: rewardArea,
      behind: !area.town && rewardArea.level < area.level,
    });
  }

  inAct.sort(
    (left, right) =>
      (order.get(left.area.id) ?? 0) - (order.get(right.area.id) ?? 0),
  );
  return {
    area,
    gap: position.areaLevel - position.charLevel,
    exp: expMultiplier(position.charLevel, position.areaLevel),
    pending: inAct,
    takenInAct,
    totalInAct: takenInAct + inAct.length,
    missedBefore,
  };
}

function normalize(line: string): string {
  return line
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\+(?=\d)|\.+$/g, "");
}

/** Linhas que um bônus do log pode ter: o texto inteiro e os pedaços separados por vírgula ou "and". */
function bonusLines(text: string): string[] {
  const whole = normalize(text);
  const parts = whole
    .split(/,\s*|\s+and\s+/)
    .map(normalize)
    .filter(Boolean);
  return [whole, ...parts];
}

/**
 * A recompensa que um bônus do log ("X has received ...") ou um ganho de pontos corresponde.
 * Entre várias iguais (os pontos de troca de arma aparecem em muitas missões), fica a da área
 * atual, depois a primeira do ato atual que ainda falta. Sem certeza, nenhuma.
 */
export function matchReward(
  data: CampaignData,
  bonusText: string,
  hint: { areaId?: string },
  taken: ReadonlySet<string>,
): QuestReward | undefined {
  const lines = new Set(bonusLines(bonusText));
  const candidates = data.rewards.filter((reward) => {
    if (taken.has(rewardKey(reward))) {
      return false;
    }

    const rewardLines = [...reward.stats, ...reward.options.flat()].map(
      normalize,
    );
    return rewardLines.some((line) => lines.has(line));
  });

  if (candidates.length <= 1) {
    return candidates[0];
  }

  const here = hint.areaId ? findArea(data, hint.areaId) : undefined;

  if (!here) {
    return undefined;
  }

  const sameArea = candidates.find((candidate) => candidate.area === here.id);

  if (sameArea) {
    return sameArea;
  }

  const areaOf = new Map(data.areas.map((area) => [area.id, area]));
  return candidates.find(
    (candidate) => areaOf.get(candidate.area)?.act === here.act,
  );
}

/** O texto de recompensa que um ganho de pontos de troca de arma corresponde. */
export function weaponSetPointsLine(points: number): string {
  return `+${points} Weapon Set Passive Skill Points`;
}
