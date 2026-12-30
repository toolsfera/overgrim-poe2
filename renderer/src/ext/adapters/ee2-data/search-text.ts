import { CLIENT_STRINGS, ITEM_BY_REF, STAT_BY_REF_V2 } from "@/assets/data";
import type { Stat } from "@/assets/data/interfaces";

/**
 * Textos do jogo para o gerador de busca, no idioma dos dados do EE2 (o mesmo
 * do jogo): linhas de stat, rótulos de propriedades e nomes de base.
 */

/** A linha do stat com "#" no valor e as formas negadas ("reduzida"), que não podem casar. */
export function statLine(
  ref: string,
): { text: string; negatives: string[] } | undefined {
  const entry = STAT_BY_REF_V2(ref);

  if (!entry) {
    return undefined;
  }

  const stats: Stat[] = "stats" in entry ? entry.stats : [entry];
  const stat = stats.find((stat) => stat.ref === ref);
  const main = stat?.matchers.find(
    (matcher) => !matcher.negate && matcher.value === undefined,
  );

  if (!stat || !main) {
    return undefined;
  }

  return {
    text: main.string,
    negatives: stat.matchers
      .filter((matcher) => matcher.negate || matcher.value !== undefined)
      .map((matcher) => matcher.string),
  };
}

/** Rótulo de CLIENT_STRINGS ("Raridade de Itens: "), se for texto. */
export function clientLabel(key: string): string | undefined {
  const value = (CLIENT_STRINGS as unknown as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

/** "Waystone (Tier #)" → "Pedra-guia (Nível #)", pelo nome da base de nível 1. */
export function baseNameTemplate(refTemplate: string): string | undefined {
  const name = ITEM_BY_REF("ITEM", refTemplate.replace("#", "1"))?.[0]?.name;

  if (!name) {
    return undefined;
  }

  // O último "1" do nome é o nível.
  return name.replace(/1(?!.*\d)/, "#");
}
