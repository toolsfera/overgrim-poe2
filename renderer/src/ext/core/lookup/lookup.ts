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
  return entries.map((entry) => ({
    ...entry,
    nameHaystack: searchHaystack(entry.names),
    haystack: searchHaystack([...entry.names, entry.detail, ...entry.text]),
    normalizedLabel: normalizeSearchText(entry.label),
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
  const order = new Map(LOOKUP_KINDS.map((key, i) => [key, i]));
  return entries
    .map((entry) => ({ entry, score: score(entry, normalized, terms) }))
    .filter(
      (scored): scored is { entry: T; score: number } => scored.score !== null,
    )
    .sort(
      (left, right) =>
        left.score - right.score ||
        (order.get(left.entry.kind) ?? 0) -
          (order.get(right.entry.kind) ?? 0) ||
        left.entry.label.length - right.entry.label.length ||
        left.entry.label.localeCompare(right.entry.label),
    )
    .slice(0, limit)
    .map((scored) => scored.entry);
}
