import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  optionalNumber,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import type { LocalizedText } from "../waystone/types";
import {
  findArea,
  rewardKey,
  type CampaignData,
  type QuestReward,
} from "./areas";

/** Na ordem em que o cartão mostra. */
export const SIGHT_KINDS = [
  "boss",
  "chest",
  "gift",
  "battle",
  "rare",
  "ritual",
  "crystal",
  "camp",
  "rune",
  "unknown",
] as const;
export type SightKind = (typeof SIGHT_KINDS)[number];

/** Algo que o jogo marca no mapa-múndi de uma área (public/ext-data/reference/area-sights.json). */
export interface AreaSight {
  kind: SightKind;
  name: LocalizedText;
  /** A frase do próprio jogo sobre o lugar. */
  hint?: LocalizedText;
  /** Chave da recompensa permanente que sai daqui (`rewardKey`). */
  reward?: string;
  /** O que o chefe diz ao morrer, em inglês e em português (só alguns dizem algo). */
  lastWords?: string[];
  /** Nomes com que ele aparece no log, quando não é o do mapa. */
  speakers?: string[];
}

export interface AreaSights {
  name: LocalizedText;
  sights: AreaSight[];
  /** Só nas batalhas da liga, que não estão em areas.json. */
  act?: number;
  level?: number;
  /** Outros ids da mesma batalha. */
  alias?: string[];
}

/** Por id de área. */
export type SightsByArea = ReadonlyMap<string, AreaSights>;

function localized(raw: unknown, path: string): LocalizedText {
  const obj = asObject(raw, path);
  return {
    en: requiredString(obj, "en", path),
    pt: requiredString(obj, "pt", path),
  };
}

function strings(
  obj: Record<string, unknown>,
  key: string,
  path: string,
): string[] | undefined {
  if (obj[key] === undefined) {
    return undefined;
  }

  return optionalArray(obj, key, path).map((line, i) => {
    if (typeof line === "string") {
      return line;
    }

    throw new FieldError(`${path}.${key}[${i}]`, "string");
  });
}

function readSight(raw: unknown, path: string): AreaSight {
  const obj = asObject(raw, path);
  const kind = SIGHT_KINDS.find((key) => key === obj.kind);

  if (!kind) {
    throw new FieldError(`${path}.kind`, SIGHT_KINDS.join(" | "));
  }

  return {
    kind,
    name: localized(obj.name, `${path}.name`),
    hint:
      obj.hint === undefined ? undefined : localized(obj.hint, `${path}.hint`),
    reward:
      obj.reward === undefined
        ? undefined
        : requiredString(obj, "reward", path),
    lastWords: strings(obj, "lastWords", path),
    speakers: strings(obj, "speakers", path),
  };
}

export function parseAreaSights(
  json: string,
): Result<SightsByArea, JsonReadError> {
  return readJson(json, (raw) => {
    const areas = asObject(asObject(raw, "$").areas, "$.areas");
    return new Map(
      Object.entries(areas).map(([id, value]): [string, AreaSights] => {
        const path = `$.areas.${id}`;
        const obj = asObject(value, path);
        return [
          id,
          {
            name: localized(obj.name, `${path}.name`),
            act: optionalNumber(obj, "act", path),
            level: optionalNumber(obj, "level", path),
            alias: strings(obj, "alias", path),
            sights: optionalArray(obj, "sights", path).map((text, i) =>
              readSight(text, `${path}.sights[${i}]`),
            ),
          },
        ];
      }),
    );
  });
}

/** O id, nestes dados, da área que o log do jogo diz (em minúsculas); cidade não conta. */
export function sightAreaId(
  data: CampaignData,
  sights: SightsByArea,
  zone: string,
): string | undefined {
  const area = findArea(data, zone);

  if (area) {
    return area.town ? undefined : area.id;
  }

  const id = zone.toLowerCase();

  if (!id.startsWith("conquerors_")) {
    return undefined;
  }

  for (const [key, { alias }] of sights) {
    if ([key, ...(alias ?? [])].some((text) => text.toLowerCase() === id)) {
      return key;
    }
  }

  return undefined;
}

export interface SightRow {
  /** Guardada entre as recompensas marcadas; a de uma recompensa é a própria `rewardKey`. */
  key: string;
  kind: SightKind;
  /** `undefined`: recompensa sem ícone no mapa, mostrada pelo nome da missão. */
  sight?: AreaSight;
  reward?: QuestReward;
  state: SightState;
}

/** `likely`: o log indica que já foi, mas não dá certeza. */
export type SightState = "open" | "likely" | "done";

/** Chave estável de um lugar da área; a de uma recompensa é a própria `rewardKey`. */
export function sightKey(areaId: string, sight: AreaSight): string {
  return sight.reward ?? `sight:${areaId}:${sight.name.en}`;
}

/** Chefes, baús, recompensas e o resto da área, numa lista só e sem repetir. */
export function sightRows(
  areaId: string,
  sights: readonly AreaSight[],
  rewards: readonly QuestReward[],
  stateOf: (key: string) => SightState,
): SightRow[] {
  const here = rewards.filter((reward) => reward.area === areaId);
  const rows = sights.map((sight): SightRow => {
    const key = sightKey(areaId, sight);
    return {
      key,
      kind: sight.kind,
      sight,
      reward: here.find((reward) => rewardKey(reward) === key),
      state: stateOf(key),
    };
  });

  for (const reward of here) {
    const key = rewardKey(reward);

    if (rows.some((row) => row.key === key)) {
      continue;
    }

    rows.push({ key, kind: "gift", reward, state: stateOf(key) });
  }

  // Na campanha, o que dá algo permanente vale mais que o chefe comum.
  const rank = (row: SightRow) =>
    row.reward ? -1 : SIGHT_KINDS.indexOf(row.kind);
  return rows.sort((left, right) => rank(left) - rank(right));
}

/** Sobre o jogo, o que se enfrenta vem antes: chefes, raros e depois o resto. */
export function fightsFirst(rows: readonly SightRow[]): SightRow[] {
  const rank = ({ kind }: SightRow) =>
    kind === "boss" ? 0 : kind === "rare" ? 1 : 2;
  return [...rows].sort((left, right) => rank(left) - rank(right));
}

/** Nome do arquivo do retrato: "Beira of the Rotten Pack" vira "beira-of-the-rotten-pack". */
export const portraitSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
