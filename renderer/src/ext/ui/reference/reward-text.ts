import { tierModText } from "../../adapters/ee2-data/crafting-text";

/** Linhas de uma recompensa numa frase, no idioma do jogo; escolhas separadas por "ou". */
export function rewardText(stats: string[], options: string[][], or: string) {
  const views = [...stats, ...options.flat()].map(tierModText);
  const byLine = new Map(
    [...stats, ...options.flat()].map((l, i) => [l, views[i].text]),
  );
  const join = (lines: string[]) =>
    lines.map((l) => byLine.get(l) ?? l).join(", ");
  return {
    text: stats.length ? join(stats) : options.map(join).join(` ${or} `),
    translated: views.every((v) => v.translated),
  };
}
