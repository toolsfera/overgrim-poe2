/**
 * Simula a caixa de busca do jogo contra o texto de um item (o Ctrl+C do jogo):
 * termos separados por espaço precisam casar todos; entre aspas o espaço faz
 * parte do termo; `!` no começo inverte; sem diferença de caixa. Serve para
 * conferir a busca antes de ir para o jogo; o jogo é quem decide no fim.
 */

export interface TestedTerm {
  /** O termo como está na busca, com aspas. */
  raw: string;
  negate: boolean;
  /** O termo cumpriu o papel: casou, ou não casou quando é `!`. */
  ok: boolean;
  /** O trecho do item que casou. */
  match?: string;
  error?: "invalid-regex";
}

export interface TestResult {
  ok: boolean;
  terms: TestedTerm[];
}

/** Divide a busca em termos; aspas sem fechar vão até o fim. */
export function splitSearchTerms(
  search: string,
): Array<{ raw: string; body: string }> {
  const out: Array<{ raw: string; body: string }> = [];

  for (const match of search.matchAll(/"([^"]*)("?)|(\S+)/g)) {
    const body = match[3] ?? match[1];

    if (!body) {
      continue;
    }

    out.push({ raw: match[0], body });
  }

  return out;
}

export function testSearch(search: string, itemText: string): TestResult {
  const terms = splitSearchTerms(search).map(({ raw, body }): TestedTerm => {
    const negate = body.startsWith("!");
    const pattern = negate ? body.slice(1) : body;
    let exp: RegExp;

    try {
      exp = new RegExp(pattern, "i");
    } catch {
      return { raw, negate, ok: false, error: "invalid-regex" };
    }

    const found = exp.exec(itemText);
    const tested: TestedTerm = { raw, negate, ok: negate ? !found : !!found };

    if (found?.[0]) {
      tested.match = found[0];
    }

    return tested;
  });
  return { ok: terms.length > 0 && terms.every((t) => t.ok), terms };
}
