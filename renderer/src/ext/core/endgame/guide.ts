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
      stages: list(root, "stages", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        art: requiredString(object, "art", path),
        name: both(object, "name", path),
        until: both(object, "until", path),
        points: texts(object, "points", path),
      })),
      maps: list(root, "maps", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        art: requiredString(object, "art", path),
        name: both(object, "name", path),
        when: both(object, "when", path),
        why: both(object, "why", path),
      })),
      later: texts(root, "later", "$"),
      tiers: list(root, "tiers", "$", (object, path) => ({
        tier: requiredString(object, "tier", path),
        level: requiredString(object, "level", path),
        prepare: both(object, "prepare", path),
        use: both(object, "use", path),
      })),
      risk: list(root, "risk", "$", (object, path) => ({
        mods: requiredString(object, "mods", path),
        tablets: requiredNumber(object, "tablets", path),
        revives: both(object, "revives", path),
        use: both(object, "use", path),
      })),
      rewards: list(root, "rewards", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        name: both(object, "name", path),
        points: texts(object, "points", path),
        art: optionalString(object, "art", path),
        item: optionalString(object, "item", path),
      })),
      atlas: {
        total: requiredNumber(atlas, "total", "$.atlas"),
        route: list(atlas, "route", "$.atlas", (object, path) => ({
          target: requiredString(object, "target", path),
          via: strings(object, "via", path),
          why: both(object, "why", path),
        })),
        rest: both(atlas, "rest", "$.atlas"),
        choices: list(atlas, "choices", "$.atlas", (object, path) => ({
          node: requiredString(object, "node", path),
          first: requiredString(object, "first", path),
          later: optionalString(object, "later", path),
        })),
        points: list(atlas, "points", "$.atlas", (object, path) => ({
          from: both(object, "from", path),
          gives: both(object, "gives", path),
          note: both(object, "note", path),
        })),
        trees: list(atlas, "trees", "$.atlas", (object, path) => ({
          mechanic: requiredString(object, "mechanic", path),
          place: maybe(object, "place", path),
          points: requiredNumber(object, "points", path),
        })),
      },
    };
  });
}
