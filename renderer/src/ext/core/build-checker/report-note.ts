/** O que a caixa de um lado do relatório diz. `count` 0 é o visto verde; sem número, só explica. */
export interface ReportNote {
  key: "pending" | "low" | "fine" | "compare";
  n: number;
  count?: number;
}

/**
 * "Tudo certo" só com um guia para comparar e nenhuma gema atrasada. Sem guia, o app só sabe se
 * algo ficou velho para o nível.
 */
export function gemsNote(
  swaps: number,
  lowGems: number,
  hasGuide: boolean,
): ReportNote {
  if (swaps) {
    return { key: "pending", n: swaps, count: swaps };
  }

  if (lowGems) {
    return { key: "low", n: lowGems, count: lowGems };
  }

  return hasGuide
    ? { key: "pending", n: 0, count: 0 }
    : { key: "compare", n: 0 };
}

export function gearNote(pending: number, hasGuide: boolean): ReportNote {
  if (pending || hasGuide) {
    return { key: "pending", n: pending, count: pending };
  }

  return { key: "fine", n: 0 };
}
