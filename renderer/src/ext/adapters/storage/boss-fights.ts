/**
 * O que o log deixou perceber de cada lugar da área (`SightRow.key`), por personagem:
 * `likely` = provavelmente feito; `open` = o jogador desmarcou, e o log antigo não remarca.
 */
export type FightMark = "likely" | "open";
export type FightMarks = Record<string, Record<string, FightMark>>;

const STORAGE_KEY = "poe2-addon:campaign-fights";

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

export function loadFightMarks(storage = defaultStorage()): FightMarks {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;
    const out: FightMarks = {};
    if (!isRecord(raw)) return out;
    for (const [char, marks] of Object.entries(raw)) {
      if (!isRecord(marks)) continue;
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
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(marks));
  } catch {
    // Cota cheia: segue só com a memória desta sessão.
  }
}
