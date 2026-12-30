import type { EndgameMarks } from "../../core/endgame/progress";
import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

/** O que cada personagem já fez no fim de jogo. */
export type EndgameProgress = Record<string, EndgameMarks>;

const STORAGE_KEY = storageName("endgame");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];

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
        .filter((entry): entry is [string, Record<string, unknown>] =>
          isRecord(entry[1]),
        )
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
