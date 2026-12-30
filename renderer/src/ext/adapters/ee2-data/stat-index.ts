import { STATS_ITERATOR } from "@/assets/data";
import type { Stat, StatOrGroup } from "@/assets/data/interfaces";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import type { StatText } from "../../core/search/builder";

/**
 * Todas as linhas de stat dos dados do EE2 no idioma do jogo, para escolher um
 * mod pelo nome no montador. Fica de fora o que é só pseudo (não aparece no item).
 */
interface IndexedStat {
  ref: string;
  text: string;
  haystack: string;
}

let index: IndexedStat[] | undefined;
let texts: string[] = [];

function build(): IndexedStat[] {
  const seen = new Set<string>();
  const out: IndexedStat[] = [];

  for (const line of STATS_ITERATOR('"matchers"') as Generator<StatOrGroup>) {
    const stats: Stat[] = "stats" in line ? line.stats : [line];

    for (const stat of stats) {
      // Alguns stats dos dados não têm bloco de trade, apesar do tipo dizer que têm.
      const ids = (stat.trade as Stat["trade"] | undefined)?.ids ?? {};
      const kinds = Object.keys(ids);

      if (kinds.length && kinds.every((kind) => kind === "pseudo")) {
        continue;
      }

      for (const matcher of stat.matchers) {
        const text = matcher.string.trim();

        if (!text || seen.has(text)) {
          continue;
        }

        seen.add(text);

        // Só a forma positiva leva a referência; as negadas entram como "outras".
        if (matcher.negate || matcher.value !== undefined) {
          texts.push(text);
          continue;
        }

        out.push({ ref: stat.ref, text, haystack: searchHaystack([text]) });
      }
    }
  }

  texts = [...texts, ...out.map((stat) => stat.text)];
  return out;
}

function all(): IndexedStat[] {
  index ??= build();
  return index;
}

/** Linhas que têm todas as palavras digitadas (começo de palavra, sem acento). */
export function findStats(
  query: string,
  limit = 12,
): Array<{ ref: string; text: string }> {
  const terms = searchTerms(query);

  if (!terms.length) {
    return [];
  }

  // As linhas mais curtas primeiro: costumam ser o mod que a pessoa procura.
  return all()
    .filter((stat) => matchesSearch(stat.haystack, terms))
    .sort((left, right) => left.text.length - right.text.length)
    .slice(0, limit)
    .map((stat) => ({ ref: stat.ref, text: stat.text }));
}

/** O texto do stat e todas as outras linhas do jogo, para o trecho não pegar outro mod. */
export function resolveStatText(ref: string): StatText | undefined {
  const stat = all().find((stat) => stat.ref === ref);

  if (!stat) {
    return undefined;
  }

  return { text: stat.text, others: texts.filter((t) => t !== stat.text) };
}
