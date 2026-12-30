/** Onde as traduções ficam. Uma interface para os testes trocarem por memória. */
export interface TranslationCache {
  get(key: string): string | undefined;
  set(entries: Array<[key: string, value: string]>): void;
}

const STORAGE_KEY = "overgrim:translations";
/** Acima disso as entradas mais antigas saem (a ordem de inserção é a idade). */
const MAX_ENTRIES = 3000;

/**
 * Cache no localStorage da janela do overlay, que o Electron mantém entre sessões.
 * Uma tradução custa uma chamada de IA; repetir a mesma nota não deve custar outra.
 */
export function localStorageTranslationCache(
  storage: Storage = window.localStorage,
): TranslationCache {
  let entries: Map<string, string> | undefined;

  const load = (): Map<string, string> => {
    if (entries) {
      return entries;
    }

    try {
      const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]") as unknown;
      entries = new Map(
        Array.isArray(raw)
          ? raw.filter(
              (entry): entry is [string, string] =>
                Array.isArray(entry) &&
                typeof entry[0] === "string" &&
                typeof entry[1] === "string",
            )
          : [],
      );
    } catch {
      entries = new Map();
    }

    return entries;
  };

  return {
    get: (key) => load().get(key),
    set(newEntries) {
      const map = load();

      for (const [key, value] of newEntries) {
        map.delete(key);
        map.set(key, value);
      }

      while (map.size > MAX_ENTRIES) {
        map.delete(map.keys().next().value!);
      }

      try {
        storage.setItem(STORAGE_KEY, JSON.stringify([...map]));
      } catch {
        // Cota cheia: segue só com a memória desta sessão.
      }
    },
  };
}
