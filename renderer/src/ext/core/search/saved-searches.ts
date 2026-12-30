import {
  GAME_SEARCH_LIMITS,
  type BuilderTerm,
  type GameSearchPlace,
  type SavedGameSearch,
} from "../settings/addon-settings";

export type { SavedGameSearch };

/**
 * Salva uma busca com nome. Nome repetido substitui a anterior no mesmo lugar e
 * mantém o atalho dela; nome ou texto vazio, ou lista cheia, não muda nada.
 */
export function saveGameSearch(
  list: SavedGameSearch[],
  entry: {
    name: string;
    text: string;
    terms?: BuilderTerm[];
    place?: GameSearchPlace;
  },
): SavedGameSearch[] {
  const name = entry.name.trim().slice(0, GAME_SEARCH_LIMITS.name);
  const text = entry.text.trim().slice(0, GAME_SEARCH_LIMITS.text);

  if (!name || !text) {
    return list;
  }

  const index = list.findIndex((search) => search.name === name);
  const saved: SavedGameSearch = {
    name,
    text,
    hotkey: index >= 0 ? list[index].hotkey : null,
  };

  if (entry.terms?.length) {
    saved.terms = entry.terms
      .slice(0, GAME_SEARCH_LIMITS.terms)
      .map((t) => ({ ...t }));
  }

  if (entry.place) {
    saved.place = entry.place;
  }

  if (index >= 0) {
    return list.map((search, i) => (i === index ? saved : search));
  }

  if (list.length >= GAME_SEARCH_LIMITS.saved) {
    return list;
  }

  return [...list, saved];
}

export function removeGameSearch(
  list: SavedGameSearch[],
  name: string,
): SavedGameSearch[] {
  return list.filter((search) => search.name !== name);
}

/** Troca o atalho de uma busca; `null` tira. */
export function setGameSearchHotkey(
  list: SavedGameSearch[],
  name: string,
  hotkey: string | null,
): SavedGameSearch[] {
  return list.map((search) =>
    search.name === name ? { ...search, hotkey } : search,
  );
}

/** Atalhos usados por mais de uma busca salva. */
export function repeatedHotkeys(list: SavedGameSearch[]): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();

  for (const { hotkey } of list) {
    if (!hotkey) {
      continue;
    }

    if (seen.has(hotkey)) {
      repeated.add(hotkey);
    }

    seen.add(hotkey);
  }

  return repeated;
}
