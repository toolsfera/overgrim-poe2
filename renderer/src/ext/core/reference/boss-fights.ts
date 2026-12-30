import type { ClientLogEvent } from "@ipc/types";
import { sightAreaId, type AreaSight, type SightsByArea } from "./area-sights";
import type { CampaignData } from "./areas";

/**
 * Chefes que o log do jogo deixa perceber. O jogo não escreve "chefe morto", mas escreve as falas:
 * algumas são de morte (certeza). Nas outras, quem lutou e saiu da área sem morrer depois da
 * última fala muito provavelmente venceu.
 */
export interface FightResult {
  area: string;
  sight: AreaSight;
  /** O chefe disse a fala de morte. */
  sure: boolean;
}

/** Uma fala só pode ser provocação de longe. */
const MIN_LINES = 2;
/** Menos que isso numa batalha da liga é entrar e sair. */
const MIN_BATTLE_MS = 45_000;

const SPEECH = /^(?<name>[^\s:@#$%&[<][^:]{0,60}): (?<words>.+)$/;

/** A fala sem as marcas de formatação do jogo ("<<set:F>>", "<i>{…}"). */
export function plainSpeech(words: string): string {
  return words
    .replace(/<<[^>]*>>|<[^>]*>/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const same = (left: string, right: string) =>
  left.toLowerCase() === right.toLowerCase();

export interface FightTracker {
  /** Recebe o log na ordem; devolve o que ficou decidido com esta linha. */
  feed(event: ClientLogEvent, text: string): FightResult[];
}

export function createFightTracker(
  data: CampaignData,
  /** Uma função porque a lista muda quando a IA traz novidades. */
  sightsNow: () => SightsByArea,
): FightTracker {
  let area = "";
  let enteredAt = 0;
  /** O personagem morreu desde que entrou na área. */
  let died = false;
  /** Falas de cada chefe desde a última morte do personagem. */
  let fights = new Map<string, { sight: AreaSight; lines: number }>();

  return {
    feed(event, text) {
      const sights = sightsNow();

      if (event.type === "load-zone") {
        const won = [...fights.values()]
          .filter((fight) => fight.lines >= MIN_LINES && !fight.sight.lastWords)
          .map(({ sight }) => ({ area, sight, sure: false }));
        // A batalha é a área inteira: sair dela vivo, depois de um tempo, é ter vencido.
        const battle = sights
          .get(area)
          ?.sights.find((sight) => sight.kind === "battle");

        if (battle && !died && event.ts - enteredAt >= MIN_BATTLE_MS) {
          won.push({ area, sight: battle, sure: false });
        }

        enteredAt = event.ts;
        died = false;
        fights = new Map();
        area = sightAreaId(data, sights, event.zone) ?? "";
        return won;
      }

      if (event.type === "player-death") {
        fights.clear();
        died = true;
        return [];
      }

      const speech = SPEECH.exec(text)?.groups;
      const sight =
        speech &&
        sights
          .get(area)
          ?.sights.find((sight) =>
            [...Object.values(sight.name), ...(sight.speakers ?? [])].some(
              (count) => same(count, speech.name),
            ),
          );

      if (!sight) {
        return [];
      }

      const words = plainSpeech(speech.words);

      if (sight.lastWords?.some((line) => same(line, words))) {
        fights.delete(sight.name.en);
        return [{ area, sight, sure: true }];
      }

      const lines = (fights.get(sight.name.en)?.lines ?? 0) + 1;
      fights.set(sight.name.en, { sight, lines });
      return [];
    },
  };
}

/**
 * Os trechos do log que são do personagem. O log só diz o nome quando alguém sobe de nível: o que
 * vem depois de um personagem novo começar (a Margem do Rio) espera a próxima subida para ter dono.
 */
export function ofCharacter<T extends { event: ClientLogEvent }>(
  log: readonly T[],
  name: string,
): T[] {
  const mine: T[] = [];
  let owner: string | undefined;
  let waiting: T[] = [];

  for (const entry of log) {
    const { event } = entry;

    if (event.type === "level-up") {
      if (owner === undefined && event.charName === name) {
        mine.push(...waiting);
      }

      waiting = [];
      owner = event.charName;
    } else if (event.type === "load-zone" && event.zone === "g1_1") {
      owner = undefined;
    }

    if (owner === undefined) {
      waiting.push(entry);
    } else if (owner === name) {
      mine.push(entry);
    }
  }

  return owner === undefined ? [...mine, ...waiting] : mine;
}
