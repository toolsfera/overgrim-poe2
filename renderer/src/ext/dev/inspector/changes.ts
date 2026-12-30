/** Uma mudança feita à mão no inspetor. */
export interface StyleChange {
  /** O elemento: nome com as classes, os pais e um pedaço do texto, para achar no código. */
  selector: string;
  inside: string;
  text: string;
  /** Arquivo do componente, quando o Vue sabe. */
  file: string;
  /** Classe a que a mudança vale; vazio = só o elemento. */
  everyone: string;
  prop: string;
  before: string;
  value: string;
}

/** Aumenta ou diminui o número em que o cursor está: "8px 12px" na posição 6 vira "8px 13px". */
export function nudge(text: string, caret: number, value: number): string {
  for (const match of text.matchAll(/-?\d*\.?\d+/g)) {
    const end = match.index + match[0].length;

    if (caret < match.index || caret > end) {
      continue;
    }

    const next = Math.round((Number(match[0]) + value) * 100) / 100;
    return text.slice(0, match.index) + next + text.slice(end);
  }

  return text;
}

/** As mudanças por elemento, com o antes e o depois, para colar no chat. */
export function changesAsJson(
  changes: Iterable<StyleChange>,
  screen: string,
): string {
  const elements = new Map<string, Record<string, unknown>>();

  for (const change of changes) {
    const { file, selector, everyone, inside, text, prop } = change;
    const where = everyone
      ? { arquivo: file, vale: `todos os .${everyone}` }
      : {
          arquivo: file,
          vale: "só este elemento",
          elemento: selector,
          dentroDe: inside,
          ...(text && { texto: text }),
        };
    const key = JSON.stringify(everyone || where);
    const entry = elements.get(key) ?? { ...where, mudancas: {} };
    Object.assign(entry.mudancas as object, {
      [prop]: { antes: change.before, depois: change.value },
    });
    elements.set(key, entry);
  }

  return JSON.stringify(
    { tela: screen, elementos: [...elements.values()] },
    null,
    2,
  );
}
