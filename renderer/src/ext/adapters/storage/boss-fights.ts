import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/**
 * O que o log deixou perceber de cada lugar da área (`SightRow.key`), por personagem:
 * `likely` = provavelmente feito; `open` = o jogador desmarcou, e o log antigo não remarca.
 */
export type FightMark = "likely" | "open";
export type FightMarks = Record<string, Record<string, FightMark>>;

const STORAGE_KEY = storageName("campaign-fights");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export function loadFightMarks(
  storage: KeyStorage | undefined = profileStorage,
): FightMarks {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;
    const out: FightMarks = {};

    if (!isRecord(raw)) {
      return out;
    }

    for (const [char, marks] of Object.entries(raw)) {
      if (!isRecord(marks)) {
        continue;
      }

      out[char] = Object.fromEntries(
        Object.entries(marks).filter(
          (entry): entry is [string, FightMark] =>
            entry[1] === "likely" || entry[1] === "open",
        ),
      );
    }

    return out;
  } catch {
    return {};
  }
}

export function saveFightMarks(
  marks: FightMarks,
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(marks));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
