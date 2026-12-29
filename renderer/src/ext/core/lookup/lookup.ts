import {
  matchesSearch,
  normalizeSearchText,
  searchHaystack,
  searchTerms,
} from "../crafting/guide-search";

/** Guias que a busca geral procura, na ordem em que os empates aparecem. */
export const LOOKUP_KINDS = [
  "unique",
  "gem",
  "base",
  "essence",
  "augment",
  "omen",
  "area",
] as const;
export type LookupKind = (typeof LOOKUP_KINDS)[number];

/** Uma linha da busca geral: algo que um guia mostra. */
export interface LookupEntry {
  kind: LookupKind;
  /** Chave em inglês, para o guia achar a linha (nome do jogo). */
  id: string;
  /** Nome no idioma do jogo. */
  label: string;
  /** Contexto curto: a base do único, a classe da base, o ato da área. */
  detail: string;
  /** Nomes que valem como "nome" (idioma do jogo e inglês). */
  names: string[];
  /** Outros textos que também acham a linha (mods, tags, efeitos). */
  text: string[];
  /** Grupo em inglês dentro do guia, quando ele filtra por grupo (classe da base). */
  group?: string;
}

export interface IndexedEntry extends LookupEntry {
  nameHaystack: string;
  haystack: string;
  normalizedLabel: string;
}

export function indexEntries(entries: LookupEntry[]): IndexedEntry[] {
  return entries.map((e) => ({
    ...e,
    nameHaystack: searchHaystack(e.names),
    haystack: searchHaystack([...e.names, e.detail, ...e.text]),
    normalizedLabel: normalizeSearchText(e.label),
  }));
}

/**
 * Quanto a linha casa com a busca (menor é melhor), ou null se não casa.
 * Nome que começa com a busca vem antes; achar só no texto (um mod, uma tag)
 * vem por último.
 */
function score(
  entry: IndexedEntry,
  query: string,
  terms: string[],
): number | null {
  if (!matchesSearch(entry.haystack, terms)) {
    return null;
  }

  if (entry.normalizedLabel === query) {
    return 0;
  }

  if (entry.normalizedLabel.startsWith(query)) {
    return 1;
  }

  if (entry.nameHaystack.includes(` ${query}`)) {
    return 2;
  }

  if (matchesSearch(entry.nameHaystack, terms)) {
    return 3;
  }

  return 4;
}

/** Procura em todos os guias; devolve as melhores linhas primeiro. */
export function searchLookup<T extends IndexedEntry>(
  entries: T[],
  query: string,
  limit = 40,
): T[] {
  const terms = searchTerms(query);

  if (!terms.length) {
    return [];
  }

  const normalized = terms.join(" ");
  const order = new Map(LOOKUP_KINDS.map((k, i) => [k, i]));
  return entries
    .map((entry) => ({ entry, score: score(entry, normalized, terms) }))
    .filter((x): x is { entry: T; score: number } => x.score !== null)
    .sort(
      (a, b) =>
        a.score - b.score ||
        (order.get(a.entry.kind) ?? 0) - (order.get(b.entry.kind) ?? 0) ||
        a.entry.label.length - b.entry.label.length ||
        a.entry.label.localeCompare(b.entry.label),
    )
    .slice(0, limit)
    .map((x) => x.entry);
}
