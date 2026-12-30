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

/** Uma aba da loja. O preço é o cheio, sem promoção. */
export interface StashTab {
  id: string;
  name: LocalizedText;
  points: number;
  holds: LocalizedText;
  /** Quem pode passar sem ela. */
  skip: LocalizedText;
  /** Serve a uma mecânica só. */
  mechanic: boolean;
}

export interface StashStyle {
  id: string;
  name: LocalizedText;
  /** O que comprar, na ordem. */
  buy: string[];
  skip: string[];
  /** Por que ainda não comprar nada. */
  wait?: LocalizedText;
}

export interface StashLayout {
  id: string;
  name: LocalizedText;
  /** Com `tab`, é uma aba da loja; sem ela, uma das quatro grátis. */
  tabs: {
    tab?: string;
    name?: LocalizedText;
    what: LocalizedText;
    affinity?: LocalizedText;
  }[];
}

export interface StashData {
  patch: string;
  reviewedAt: string;
  tabs: StashTab[];
  styles: StashStyle[];
  layouts: StashLayout[];
  affinity: LocalizedText[];
  affinityNotes: LocalizedText[];
}

export function parseStash(json: string): Result<StashData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    return {
      patch: requiredString(root, "patch", "$"),
      reviewedAt: requiredString(root, "reviewedAt", "$"),
      tabs: list(root, "tabs", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        name: both(object, "name", path),
        points: requiredNumber(object, "points", path),
        holds: both(object, "holds", path),
        skip: both(object, "skip", path),
        mechanic: object.mechanic === true,
      })),
      styles: list(root, "styles", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        name: both(object, "name", path),
        buy: strings(object, "buy", path),
        skip: strings(object, "skip", path),
        wait: maybe(object, "wait", path),
      })),
      layouts: list(root, "layouts", "$", (object, path) => ({
        id: requiredString(object, "id", path),
        name: both(object, "name", path),
        tabs: list(object, "tabs", path, (tab, tabAt) => ({
          tab: optionalString(tab, "tab", tabAt),
          name: maybe(tab, "name", tabAt),
          what: both(tab, "what", tabAt),
          affinity: maybe(tab, "affinity", tabAt),
        })),
      })),
      affinity: texts(root, "affinity", "$"),
      affinityNotes: texts(root, "affinityNotes", "$"),
    };
  });
}

export interface StashAdvice {
  /** A próxima a comprar; sem ela, as principais já estão compradas. */
  next?: StashTab;
  /** As seguintes, na ordem. */
  then: StashTab[];
  skip: StashTab[];
}

/** O que comprar em seguida, pulando o que a pessoa já tem. */
export function stashAdvice(
  tabs: readonly StashTab[],
  style: StashStyle,
  owned: readonly string[],
): StashAdvice {
  const find = (ids: readonly string[]) =>
    ids
      .filter((id) => !owned.includes(id))
      .flatMap((id) => tabs.find((tab) => tab.id === id) ?? []);
  const [next, ...then] = find(style.buy);
  return { next, then, skip: find(style.skip) };
}

/** Pontos de uma organização inteira e quanto falta para quem já tem parte dela. */
export function layoutCost(
  tabs: readonly StashTab[],
  layout: StashLayout,
  owned: readonly string[],
): { total: number; missing: number } {
  let total = 0;
  let missing = 0;

  for (const { tab: id } of layout.tabs) {
    const points = tabs.find((tab) => tab.id === id)?.points ?? 0;
    total += points;

    if (id && !owned.includes(id)) {
      missing += points;
    }
  }

  return { total, missing };
}
