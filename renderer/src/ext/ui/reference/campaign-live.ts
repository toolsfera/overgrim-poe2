import { reactive } from "vue";
import type { ClientLogEvent } from "@ipc/types";
import { levelUpOf } from "@ipc/ext/current-character";
import { parseClientLogText } from "../../adapters/ee2/client-log-parser";
import {
  findArea,
  restingPlace,
  rewardKey,
  type CampaignData,
  type QuestReward,
} from "../../core/reference/areas";
import {
  matchReward,
  weaponSetPointsLine,
} from "../../core/reference/campaign-progress";
import { furtherArea } from "../../core/lore/unlock";
import { sightKey, type SightState } from "../../core/reference/area-sights";
import {
  createFightTracker,
  ofCharacter,
  type FightResult,
  type FightTracker,
} from "../../core/reference/boss-fights";
import { loadCampaign } from "../../adapters/ext-data/load-crafting-data";
import { toolStorageReady } from "../../adapters/host/tool-storage";
import { areaSights, loadSights } from "../area/sights-store";
import { visitEndgameZone } from "../endgame/endgame-store";
import { fetchCampaignLog } from "../../adapters/host/build-files-client";
import {
  loadFightMarks,
  saveFightMarks,
  type FightMark,
  type FightMarks,
} from "../../adapters/storage/boss-fights";
import {
  loadTakenRewards,
  saveTakenRewards,
  type TakenRewards,
} from "../../adapters/storage/campaign-progress";
import {
  loadFurthestAreas,
  saveFurthestAreas,
  type FurthestAreas,
} from "../../adapters/storage/campaign-furthest";

export type CampaignSource = "unknown" | "historical" | "live";

/**
 * O que o log do cliente disse sobre a campanha nesta sessão do overlay. Os eventos chegam por
 * useClientLog (src/web/client-log/client-log.ts, ponto [ext]); o nível do personagem fica com o
 * próprio useClientLog, que a janela de XP do EE2 também usa e deixa corrigir à mão.
 */
export const campaignLive = reactive({
  /** Algum evento do log ao vivo já chegou nesta sessão. */
  seen: false,
  /** Origem dos dados de área exibidos: desconhecido, replay do histórico ou evento ao vivo. */
  source: "unknown" as CampaignSource,
  /** Timestamp do último evento relevante lido do log (ms; 0 se desconhecido). */
  lastEventTs: 0,
  /** Id da última área em que o personagem entrou, como o log escreve (minúsculas). */
  zone: "",
  /** Id da última área da campanha (fica quando o personagem vai ao esconderijo ou a um mapa). */
  areaId: "",
  areaLevel: 0,
  /** Nível da última área com monstros, até em mapas (0 = ainda não se sabe). */
  fightLevel: 0,
  charName: "",
  /** Classe e nível da última subida de nível nesta sessão (0 = ainda nenhuma). */
  charClass: "",
  charLevel: 0,
  /** Recompensas marcadas, por personagem ("" enquanto o log não disse o nome). */
  taken: loadTakenRewards() as TakenRewards,
  /** Chefes que o log deixou perceber, por personagem. */
  fights: loadFightMarks() as FightMarks,
  /** Mortes do personagem em cada área, nesta sessão do overlay. */
  deaths: {} as Record<string, number>,
  /** A última recompensa marcada sozinha pelo log, para avisar na janela. */
  lastAuto: "",
  /** Área mais adiantada de cada personagem; a janela da história abre até ali. */
  furthest: loadFurthestAreas() as FurthestAreas,
});

export function takenSet(char = campaignLive.charName): Set<string> {
  return new Set(campaignLive.taken[char] ?? []);
}

export function setRewardTaken(reward: QuestReward, enabled: boolean): void {
  setMarked(rewardKey(reward), enabled);
}

/** Marca uma recompensa ou um chefe/baú da área (`SightRow.key`) como feito. */
export function setMarked(key: string, enabled: boolean): void {
  const char = campaignLive.charName;
  const current = new Set(campaignLive.taken[char] ?? []);

  if (enabled) {
    current.add(key);
  } else {
    current.delete(key);
  }

  // Desmarcado à mão fica anotado: reler o log antigo não pode marcar de novo.
  setFightMark(key, enabled ? undefined : "open");
  campaignLive.taken = { ...campaignLive.taken, [char]: [...current] };
  saveTakenRewards(campaignLive.taken);
}

function setFightMark(key: string, mark: FightMark | undefined): void {
  const char = campaignLive.charName;
  const marks = { ...campaignLive.fights[char] };

  if (mark) {
    marks[key] = mark;
  } else {
    Reflect.deleteProperty(marks, key);
  }

  campaignLive.fights = { ...campaignLive.fights, [char]: marks };
  saveFightMarks(campaignLive.fights);
}

/** O que se sabe de um lugar da área para o personagem de agora. */
export function sightState(key: string): SightState {
  const char = campaignLive.charName;

  if (campaignLive.taken[char]?.includes(key)) {
    return "done";
  }

  return campaignLive.fights[char]?.[key] === "likely" ? "likely" : "open";
}

/** O nome do personagem apareceu: o que foi marcado sem nome passa a ser dele. */
function setCharacter(name: string) {
  if (!name || name === campaignLive.charName) {
    return;
  }

  const unnamed = campaignLive.taken[""];
  campaignLive.charName = name;
  const unnamedArea = campaignLive.furthest[""];

  if (unnamedArea && !campaignLive.furthest[name]) {
    const next = { ...campaignLive.furthest, [name]: unnamedArea };
    Reflect.deleteProperty(next, "");
    campaignLive.furthest = next;
    saveFurthestAreas(next);
  }

  if (unnamed?.length) {
    const known = campaignLive.taken[name] ?? [];
    const next = {
      ...campaignLive.taken,
      [name]: [...new Set([...known, ...unnamed])],
    };
    Reflect.deleteProperty(next, "");
    campaignLive.taken = next;
    saveTakenRewards(next);
  }
}

let data: CampaignData | undefined;
let tracker: FightTracker | undefined;
let queue: Promise<void> = Promise.resolve();

async function ensureData(): Promise<CampaignData | undefined> {
  if (data) {
    return data;
  }

  const campaign = await loadCampaign();

  if (campaign.isErr()) {
    return undefined;
  }

  await Promise.all([loadSights(), toolStorageReady("sight-updates")]);
  data = campaign.value;
  tracker = createFightTracker(data, () => areaSights.value);
  return data;
}

/** Processa na ordem do log, depois de carregar as áreas uma vez. */
function withData(action: (data: CampaignData) => void) {
  queue = queue
    .then(async () => {
      const data = await ensureData();

      if (data) {
        action(data);
      }
    })
    .catch(() => undefined);
}

function autoMark(text: string) {
  withData((data) => {
    const reward = matchReward(
      data,
      text,
      { areaId: campaignLive.areaId },
      takenSet(),
    );

    if (!reward) {
      return;
    }

    setRewardTaken(reward, true);
    campaignLive.lastAuto = rewardKey(reward);
  });
}

/** Um chefe com recompensa nunca fica "feito" só pela luta: o item dele ainda precisa ser usado. */
function markFight({ area, sight, sure }: FightResult): void {
  const key = sightKey(area, sight);

  if (sightState(key) === "done") {
    return;
  }

  if (sure && !sight.reward) {
    setMarked(key, true);
  } else {
    setFightMark(key, "likely");
  }
}

/** A última linha do log que o histórico já contou. */
let countedUntil = { ts: 0, ms: 0 };
const isCounted = (event: ClientLogEvent) =>
  event.ts < countedUntil.ts ||
  (event.ts === countedUntil.ts && event.ms <= countedUntil.ms);

const LOG_LINE =
  /^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) (\d+) [a-f0-9]+ \[\S+ \S+ \S+\] (.*)$/;

/**
 * O que o personagem já fez antes de o app abrir, pelo log do jogo: chefes, recompensas e a área
 * em que ele está. Não mexe no que o jogador marcou ou desmarcou.
 */
let historyLoaded = false;
let historyInFlight = false;
const SAFE_ZONE = /town|hideout/i;

export function loadCampaignHistory(): void {
  if (historyInFlight || (historyLoaded && campaignLive.areaId)) {
    return;
  }

  historyInFlight = true;
  queue = queue
    .then(async () => {
      const response = await fetchCampaignLog();

      if (response.isErr() || !response.value.ok || !response.value.enabled) {
        return;
      }

      const log = response.value.lines.flatMap((line) => {
        const [, date, ms, text] = LOG_LINE.exec(line) ?? [];

        if (!text) {
          return [];
        }

        const event = parseClientLogText(text, date, Number(ms), 0);
        // O jogo pode ter mudado de idioma: o EE2 só lê a subida de nível no de agora.
        const level = event.type === "log" && levelUpOf(text.slice(2));

        if (!level) {
          return [{ text, event }];
        }

        const { ts: timestamp } = event;
        return [
          {
            text,
            event: {
              ts: timestamp,
              ms: event.ms,
              type: "level-up" as const,
              level: level.level,
              charName: level.name,
              charClass: level.className,
            },
          },
        ];
      });
      const data = await ensureData();

      if (data) {
        replay(data, log);
        historyLoaded = true;
      }
    })
    .catch(() => undefined)
    .finally(() => {
      historyInFlight = false;
    });
}

/** Recompensas que o histórico já encontrou, para duas linhas iguais não caírem na mesma. */
const replayed = new Set<string>();

function replay(
  data: CampaignData,
  log: { text: string; event: ClientLogEvent }[],
): void {
  const last = log[log.length - 1]?.event;

  if (!tracker || !last) {
    return;
  }

  let currentZone = "";
  let lastAny: Extract<ClientLogEvent, { type: "level-up" }> | undefined;
  let lastCombat: Extract<ClientLogEvent, { type: "level-up" }> | undefined;
  const tagged = log.map((entry) => {
    if (entry.event.type === "load-zone") {
      currentZone = entry.event.zone;
    }

    if (entry.event.type === "level-up") {
      lastAny = entry.event;

      if (!currentZone || !SAFE_ZONE.test(currentZone)) {
        lastCombat = entry.event;
      }
    }

    return {
      entry,
      inSafeZone: Boolean(currentZone && SAFE_ZONE.test(currentZone)),
    };
  });
  const picked = lastCombat ?? lastAny;

  if (picked) {
    if (!campaignLive.charName) {
      setCharacter(picked.charName);
    }

    if (
      campaignLive.charLevel === 0 &&
      picked.charName === campaignLive.charName
    ) {
      campaignLive.charClass = picked.charClass;
      campaignLive.charLevel = picked.level;
    }
  }

  const filteredLog = tagged
    .filter(({ entry, inSafeZone }) => {
      if (
        entry.event.type === "level-up" &&
        inSafeZone &&
        campaignLive.charName &&
        entry.event.charName !== campaignLive.charName
      ) {
        return false;
      }

      return true;
    })
    .map(({ entry }) => entry);
  const touched = new Set([
    ...takenSet(),
    ...Object.keys(campaignLive.fights[campaignLive.charName] ?? {}),
  ]);
  let areaId = "";
  let areaLevel = 0;
  let furthestArea = "";

  for (const { text, event } of ofCharacter(
    filteredLog,
    campaignLive.charName,
  )) {
    for (const result of tracker.feed(event, text)) {
      if (!touched.has(sightKey(result.area, result.sight))) {
        markFight(result);
      }
    }

    if (event.type === "load-zone") {
      visitEndgameZone(campaignLive.charName, event.zone);

      if (findArea(data, event.zone)) {
        areaId = event.zone;
        areaLevel = event.areaLevel;
        furthestArea = furtherArea(
          data.areas,
          furthestArea || undefined,
          event.zone,
        );
      }

      if (!campaignLive.seen) {
        enterZone(event.zone, event.areaLevel);
      }
    }

    const bonus = bonusLine(event);
    // As já marcadas entram na conta, senão a mesma linha do log marcaria outra recompensa.
    const reward = bonus && matchReward(data, bonus, { areaId }, replayed);

    if (!reward) {
      continue;
    }

    replayed.add(rewardKey(reward));

    if (!touched.has(rewardKey(reward))) {
      setRewardTaken(reward, true);
    }
  }

  if (!areaId) {
    // Generating level sempre vem do cliente local: serve de reserva se o nome não casou.
    for (const { event } of log) {
      if (event.type !== "load-zone") {
        continue;
      }

      if (!findArea(data, event.zone)) {
        continue;
      }

      areaId = event.zone;
      areaLevel = event.areaLevel;
      furthestArea = furtherArea(
        data.areas,
        furthestArea || undefined,
        event.zone,
      );
    }
  }

  if (furthestArea) {
    reachArea(data, furthestArea);
  }

  // Uma área nova que chegou enquanto o histórico era lido vale mais que ele.
  if (areaId && !campaignLive.areaId) {
    campaignLive.areaId = areaId;
    campaignLive.areaLevel = areaLevel;

    if (campaignLive.source === "unknown") {
      campaignLive.source = "historical";
    }
  }

  if (last.ts && !campaignLive.lastEventTs) {
    campaignLive.lastEventTs = last.ts;
  }

  countedUntil = { ts: last.ts, ms: last.ms };
}

function bonusLine(event: ClientLogEvent): string | undefined {
  if (event.type === "permanent-bonus") {
    return event.permanentBonus;
  }

  if (event.type === "skill-point" && event.pointType === "weapon-set") {
    return weaponSetPointsLine(event.points);
  }

  return undefined;
}

function reachArea(data: CampaignData, zone: string) {
  const char = campaignLive.charName;
  const current = campaignLive.furthest[char];
  const next = furtherArea(data.areas, current, zone);

  if (next === current) {
    return;
  }

  campaignLive.furthest = { ...campaignLive.furthest, [char]: next };
  saveFurthestAreas(campaignLive.furthest);
}

function enterZone(zone: string, level: number): void {
  campaignLive.zone = zone;

  if (!restingPlace(zone)) {
    campaignLive.fightLevel = level;
  }
}

/** Chamado pelo useClientLog do EE2 a cada evento lido do Client.txt. */
export function handleCampaignLogEvent(event: ClientLogEvent, text = ""): void {
  withData(() => {
    if (!isCounted(event)) {
      tracker?.feed(event, text).forEach(markFight);
    }
  });

  switch (event.type) {
    case "load-zone":
      campaignLive.seen = true;
      campaignLive.source = "live";
      campaignLive.lastEventTs = event.ts || Date.now();
      enterZone(event.zone, event.areaLevel);
      visitEndgameZone(campaignLive.charName, event.zone);
      withData((data) => {
        if (findArea(data, event.zone)) {
          campaignLive.areaId = event.zone;
          campaignLive.areaLevel = event.areaLevel;
          reachArea(data, event.zone);
        }
      });
      break;
    case "player-death":
      // Mortes de outros no grupo também saem no log.
      if (campaignLive.charName && event.charName !== campaignLive.charName) {
        break;
      }

      campaignLive.deaths = {
        ...campaignLive.deaths,
        [campaignLive.zone]: (campaignLive.deaths[campaignLive.zone] ?? 0) + 1,
      };
      break;
    case "level-up":
      if (
        SAFE_ZONE.test(campaignLive.zone) &&
        campaignLive.charName &&
        event.charName !== campaignLive.charName
      ) {
        break;
      }

      campaignLive.seen = true;
      campaignLive.source = "live";
      campaignLive.lastEventTs = event.ts || Date.now();
      setCharacter(event.charName);
      campaignLive.charClass = event.charClass;
      campaignLive.charLevel = event.level;
      break;
    case "permanent-bonus":
      campaignLive.seen = true;
      campaignLive.source = "live";
      campaignLive.lastEventTs = event.ts || Date.now();
      setCharacter(event.charName);
      withData(() => {
        if (!isCounted(event)) {
          autoMark(event.permanentBonus);
        }
      });
      break;
    case "skill-point":
      if (event.pointType === "weapon-set") {
        withData(() => {
          if (!isCounted(event)) {
            autoMark(weaponSetPointsLine(event.points));
          }
        });
      }

      break;
    default:
      break;
  }
}

/** Para os testes: permite rodar loadCampaignHistory de novo com outro log. */
export function resetCampaignHistoryForTest(): void {
  historyLoaded = false;
  historyInFlight = false;
  countedUntil = { ts: 0, ms: 0 };
  replayed.clear();
  campaignLive.seen = false;
  campaignLive.source = "unknown";
  campaignLive.lastEventTs = 0;
  campaignLive.zone = "";
  campaignLive.areaId = "";
  campaignLive.areaLevel = 0;
  campaignLive.fightLevel = 0;
  campaignLive.charName = "";
  campaignLive.charClass = "";
  campaignLive.charLevel = 0;
  campaignLive.taken = {};
  campaignLive.fights = {};
  campaignLive.deaths = {};
  campaignLive.lastAuto = "";
  campaignLive.furthest = {};
}

/** Para a vitrine e os testes: põe o estado como se o log tivesse dito isso. */
export function setCampaignLiveForPreview(state: {
  areaId: string;
  areaLevel: number;
  charName: string;
  taken: string[];
  source?: CampaignSource;
}): void {
  campaignLive.seen = (state.source ?? "live") === "live";
  campaignLive.source = state.source ?? "live";
  campaignLive.lastEventTs = Date.now();
  campaignLive.zone = state.areaId;
  campaignLive.areaId = state.areaId;
  campaignLive.areaLevel = state.areaLevel;
  campaignLive.charName = state.charName;
  campaignLive.taken = { [state.charName]: state.taken };
  campaignLive.furthest = { [state.charName]: state.areaId };
}
