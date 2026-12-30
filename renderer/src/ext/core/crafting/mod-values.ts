/** Pedaço do texto de um mod: valor (número ou faixa) ou o resto do texto. */
export interface ModTextPart {
  text: string;
  value: boolean;
}

/**
 * Números e faixas de um mod: `+(40-59)`, `(11-16)`, `15%`, `+1%`, `0.5`.
 * O sinal e o `%` colados vão junto, como o jogo mostra.
 */
const VALUE = /[+-]?(?:\(\d+(?:[.,]\d+)?-\d+(?:[.,]\d+)?\)|\d+(?:[.,]\d+)?)%?/g;

/** Separa os valores do texto, para pintá-los à parte como o jogo faz. */
export function splitModValues(text: string): ModTextPart[] {
  const parts: ModTextPart[] = [];
  let last = 0;

  for (const match of text.matchAll(VALUE)) {
    const start = match.index;

    if (start > last) {
      parts.push({ text: text.slice(last, start), value: false });
    }

    parts.push({ text: match[0], value: true });
    last = start + match[0].length;
  }

  if (last < text.length) {
    parts.push({ text: text.slice(last), value: false });
  }

  return parts;
}
