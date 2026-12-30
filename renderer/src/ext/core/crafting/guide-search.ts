import { SAVED_SEARCH_LIMITS } from "../settings/addon-settings";

/**
 * Busca dos guias (essências, presságios, runas): o jogador digita palavras soltas
 * e a linha aparece se tiver todas, em qualquer ordem, sem ligar para acento nem
 * caixa ("orbe caos" acha "Orbe do Caos"). Cada palavra casa com o começo de uma
 * palavra do texto: "sufix" acha "sufixos", mas "vida" não acha "agressividade".
 */

/** Texto comparável: sem acento, minúsculo, só letras e números separados por espaço. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Palavras da busca já normalizadas; busca vazia vira lista vazia. */
export function searchTerms(query: string): string[] {
  const text = normalizeSearchText(query);
  return text ? text.split(" ") : [];
}

/**
 * Prepara o texto de uma linha para a busca: junta tudo o que o jogador pode
 * procurar nela (nome, efeitos, grupo) num texto só, já normalizado.
 */
export function searchHaystack(parts: Iterable<string>): string {
  // Espaço na frente: toda palavra começa depois de um espaço.
  return ` ${normalizeSearchText([...parts].join(" "))}`;
}

/** A linha passa se tiver todas as palavras. Sem palavras, tudo passa. */
export function matchesSearch(haystack: string, terms: string[]): boolean {
  return terms.every((term) => haystack.includes(` ${term}`));
}

/** Busca salva nova vai para o fim; repetida ou vazia não muda nada. */
export function addSavedSearch(list: string[], query: string): string[] {
  const clean = query.trim().slice(0, SAVED_SEARCH_LIMITS.length);

  if (!clean || list.includes(clean)) {
    return list;
  }

  if (list.length >= SAVED_SEARCH_LIMITS.perGuide) {
    return list;
  }

  return [...list, clean];
}

export function removeSavedSearch(list: string[], query: string): string[] {
  return list.filter((text) => text !== query);
}
