import type { EndgameMarks } from "../../core/endgame/progress";

/** O que cada personagem já fez no fim de jogo. */
export type EndgameProgress = Record<string, EndgameMarks>;

const STORAGE_KEY = "poe2-addon:endgame";

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}
const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export function loadEndgameProgress(
  storage = defaultStorage(),
): EndgameProgress {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;
    if (!isRecord(raw)) return {};
    return Object.fromEntries(
      Object.entries(raw)
        .filter((e): e is [string, Record<string, unknown>] => isRecord(e[1]))
        .map(([char, marks]) => [
          char,
          { done: strings(marks.done), visited: strings(marks.visited) },
        ]),
    );
  } catch {
    return {};
  }
}

export function saveEndgameProgress(
  progress: EndgameProgress,
  storage = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Cota cheia: segue só com a memória desta sessão.
  }
}
