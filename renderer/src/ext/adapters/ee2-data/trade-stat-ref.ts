import { STAT_BY_MATCH_STR_V2, STATS_ITERATOR } from "@/assets/data";
import type { Stat, StatOrGroup } from "@/assets/data/interfaces";

/**
 * Do id de stat do trade (ex.: `explicit.stat_123`) para a ref em inglês do EE2:
 * assim um mod de um anúncio passa pelas mesmas regras de build que o item na mão.
 * O índice é montado uma vez, na primeira consulta.
 */
let index: Map<string, string> | undefined;

function build(): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of STATS_ITERATOR('"ids"') as Generator<StatOrGroup>) {
    const stats: Stat[] = "stats" in line ? line.stats : [line];
    for (const stat of stats) {
      const ids = (stat.trade as Stat["trade"] | undefined)?.ids ?? {};
      for (const list of Object.values(ids)) {
        for (const id of list ?? []) {
          if (!out.has(id)) out.set(id, stat.ref);
          // Alguns anúncios mandam só "stat_123", sem o tipo na frente.
          const bare = id.slice(id.indexOf(".") + 1);
          if (!out.has(bare)) out.set(bare, stat.ref);
        }
      }
    }
  }
  return out;
}

export function tradeStatRef(id: string | undefined): string | undefined {
  if (!id) return undefined;
  index ??= build();
  return index.get(id) ?? index.get(id.slice(id.indexOf(".") + 1));
}

/** Pelo texto do anúncio (idioma do jogo): números viram `#`, como nos dados. */
export function textStatRef(text: string): string | undefined {
  const matchStr = text.replace(/\d+(?:\.\d+)?/g, "#").trim();
  const found = STAT_BY_MATCH_STR_V2(matchStr);
  if (!found) return undefined;
  if (!("stats" in found)) return found.ref;
  const exact = found.stats.find((stat) =>
    stat.matchers.some((m) => m.string === matchStr || m.advanced === matchStr),
  );
  return (exact ?? found.stats[0])?.ref;
}

/** A ref de uma linha de anúncio: pelo id do trade e, sem ele, pelo texto. */
export function tradeLineRef(
  hash: string | undefined,
  text: string,
): string | undefined {
  return tradeStatRef(hash) ?? textStatRef(text);
}
