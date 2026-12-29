import type { Result } from "neverthrow";
import {
  asObject,
  optionalString,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { both, list, maybe, strings, texts } from "../shared/localized-json";
import type { LocalizedText } from "../waystone/types";
import type { EndgameTip } from "./endgame";

/** Uma etapa do fim de jogo, na ordem em que se faz. */
export interface GuideStage {
  id: string;
  art: string;
  name: LocalizedText;
  /** Quando passar para a próxima. */
  until: LocalizedText;
  points: LocalizedText[];
}

export interface EndgameGuide {
  patch: string;
  stages: GuideStage[];
  /** Qual mapa abrir, do que mais vale ao que menos vale. */
  maps: {
    id: string;
    art: string;
    name: LocalizedText;
    when: LocalizedText;
    why: LocalizedText;
  }[];
  later: LocalizedText[];
  tiers: {
    tier: string;
    level: string;
    prepare: LocalizedText;
    use: LocalizedText;
  }[];
  risk: {
    mods: string;
    tablets: number;
    revives: LocalizedText;
    use: LocalizedText;
  }[];
  rewards: EndgameTip[];
  atlas: AtlasGuide;
}

/** Os nós vão pelo nome em inglês, o mesmo de `atlas-tree.json`. */
export interface AtlasGuide {
  /** Pontos para encher a árvore; os nós de mapa único não custam. */
  total: number;
  route: { target: string; via: string[]; why: LocalizedText }[];
  rest: LocalizedText;
  choices: { node: string; first: string; later?: string }[];
  points: { from: LocalizedText; gives: LocalizedText; note: LocalizedText }[];
  /** Mecânicas com árvore própria: o id de `mechanics.json` e onde ganhar os pontos. */
  trees: { mechanic: string; place?: LocalizedText; points: number }[];
}

export function parseGuide(json: string): Result<EndgameGuide, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const atlas = asObject(root.atlas, "$.atlas");
    return {
      patch: requiredString(root, "patch", "$"),
      stages: list(root, "stages", "$", (o, at) => ({
        id: requiredString(o, "id", at),
        art: requiredString(o, "art", at),
        name: both(o, "name", at),
        until: both(o, "until", at),
        points: texts(o, "points", at),
      })),
      maps: list(root, "maps", "$", (o, at) => ({
        id: requiredString(o, "id", at),
        art: requiredString(o, "art", at),
        name: both(o, "name", at),
        when: both(o, "when", at),
        why: both(o, "why", at),
      })),
      later: texts(root, "later", "$"),
      tiers: list(root, "tiers", "$", (o, at) => ({
        tier: requiredString(o, "tier", at),
        level: requiredString(o, "level", at),
        prepare: both(o, "prepare", at),
        use: both(o, "use", at),
      })),
      risk: list(root, "risk", "$", (o, at) => ({
        mods: requiredString(o, "mods", at),
        tablets: requiredNumber(o, "tablets", at),
        revives: both(o, "revives", at),
        use: both(o, "use", at),
      })),
      rewards: list(root, "rewards", "$", (o, at) => ({
        id: requiredString(o, "id", at),
        name: both(o, "name", at),
        points: texts(o, "points", at),
        art: optionalString(o, "art", at),
        item: optionalString(o, "item", at),
      })),
      atlas: {
        total: requiredNumber(atlas, "total", "$.atlas"),
        route: list(atlas, "route", "$.atlas", (o, at) => ({
          target: requiredString(o, "target", at),
          via: strings(o, "via", at),
          why: both(o, "why", at),
        })),
        rest: both(atlas, "rest", "$.atlas"),
        choices: list(atlas, "choices", "$.atlas", (o, at) => ({
          node: requiredString(o, "node", at),
          first: requiredString(o, "first", at),
          later: optionalString(o, "later", at),
        })),
        points: list(atlas, "points", "$.atlas", (o, at) => ({
          from: both(o, "from", at),
          gives: both(o, "gives", at),
          note: both(o, "note", at),
        })),
        trees: list(atlas, "trees", "$.atlas", (o, at) => ({
          mechanic: requiredString(o, "mechanic", at),
          place: maybe(o, "place", at),
          points: requiredNumber(o, "points", at),
        })),
      },
    };
  });
}
