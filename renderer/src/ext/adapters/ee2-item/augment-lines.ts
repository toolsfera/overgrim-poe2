import type { EditorItem } from "@/parser/ParsedItem";
import { cleanEffect } from "../ee2-data/clean-text";
import { tradeStatRef } from "../ee2-data/trade-stat-ref";

/** Cada efeito de uma runa, com o texto pronto para a tela e a referência do trade. */
export function augmentLines(
  augment: Pick<EditorItem, "displayString" | "stats">,
): Array<{ text: string; refs: string[] }> {
  const refs = augment.stats.map((stat) => tradeStatRef(stat.tradeId?.[0]));
  const texts = augment.displayString.split("\n").map(cleanEffect);

  if (texts.length !== refs.length) {
    return [{ text: texts.join("\n"), refs: refs.flatMap((ref) => ref ?? []) }];
  }

  return texts.map((text, i) => ({ text, refs: refs[i] ? [refs[i]!] : [] }));
}
