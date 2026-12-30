import { STAT_BY_MATCH_STR_V2, STATS_ITERATOR } from "@/assets/data";
import type { Stat, StatOrGroup } from "@/assets/data/interfaces";

/**
 * Do id de stat do trade (ex.: `explicit.stat_123`) para a ref em inglês do EE2:
 * assim um mod de um anúncio passa pelas mesmas regras de build que o item na mão.
 * O índice é montado uma vez, na primeira consulta.
 */
let index: Map<string, Stat> | undefined;

function build(): Map<string, Stat> {
  const out = new Map<string, Stat>();

  for (const line of STATS_ITERATOR('"ids"') as Generator<StatOrGroup>) {
    const stats: Stat[] = "stats" in line ? line.stats : [line];

    for (const stat of stats) {
      const ids = (stat.trade as Stat["trade"] | undefined)?.ids ?? {};

      for (const id of Object.values(ids).flatMap((list) => list ?? [])) {
        if (!out.has(id)) {
          out.set(id, stat);
        }

        // Alguns anúncios mandam só "stat_123", sem o tipo na frente.
        const bare = id.slice(id.indexOf(".") + 1);

        if (!out.has(bare)) {
          out.set(bare, stat);
        }
      }
    }
  }

  return out;
}

function statById(id: string | undefined): Stat | undefined {
  if (!id) {
    return undefined;
  }

  index ??= build();
  return index.get(id) ?? index.get(id.slice(id.indexOf(".") + 1));
}

export function tradeStatRef(id: string | undefined): string | undefined {
  return statById(id)?.ref;
}

function statByText(text: string): Stat | undefined {
  const matchStr = text.replace(/\d+(?:\.\d+)?/g, "#").trim();
  // O trade escreve o "+" que os dados guardam sem.
  const found =
    STAT_BY_MATCH_STR_V2(matchStr) ??
    STAT_BY_MATCH_STR_V2(matchStr.replace(/\+#/g, "#"));

  if (!found) {
    return undefined;
  }

  if (!("stats" in found)) {
    return found;
  }

  const exact = found.stats.find((stat) =>
    stat.matchers.some(
      (matcher) => matcher.string === matchStr || matcher.advanced === matchStr,
    ),
  );
  return exact ?? found.stats[0];
}

/** Pelo texto do anúncio (idioma do jogo): números viram `#`, como nos dados. */
export function textStatRef(text: string): string | undefined {
  return statByText(text)?.ref;
}

/** A ref de uma linha de anúncio: pelo id do trade e, sem ele, pelo texto. */
export function tradeLineRef(
  hash: string | undefined,
  text: string,
): string | undefined {
  return tradeStatRef(hash) ?? textStatRef(text);
}

/** 1 = quanto maior o número da linha, melhor; -1 = quanto menor. "Reduzido em" inverte o atributo. */
export function tradeLineBetter(
  hash: string | undefined,
  text: string,
): 1 | -1 | undefined {
  const stat = statById(hash) ?? statByText(text);

  if (!stat?.better) {
    return undefined;
  }

  const line = text.replace(/[+-]?\d+(?:[.,]\d+)?/g, "#").trim();
  const negated = stat.matchers.some(
    (matcher) =>
      matcher.negate && (matcher.string === line || matcher.advanced === line),
  );
  return stat.better > 0 === !negated ? 1 : -1;
}
