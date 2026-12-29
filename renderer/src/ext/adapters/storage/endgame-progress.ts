import type { EndgameMarks } from "../../core/endgame/progress";
import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/** O que cada personagem já fez no fim de jogo. */
export type EndgameProgress = Record<string, EndgameMarks>;

const STORAGE_KEY = storageName("endgame");

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export function loadEndgameProgress(
  storage: KeyStorage | undefined = profileStorage,
): EndgameProgress {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as unknown;

    if (!isRecord(raw)) {
      return {};
    }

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
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Segue só com a memória desta sessão.
  }
}
