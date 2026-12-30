import { tierModText } from "../../adapters/ee2-data/crafting-text";

/** Linhas de uma recompensa numa frase, no idioma do jogo; escolhas separadas por "ou". */
export function rewardText(
  stats: string[],
  options: string[][],
  separator: string,
) {
  const views = [...stats, ...options.flat()].map(tierModText);
  const byLine = new Map(
    [...stats, ...options.flat()].map((stat, i) => [stat, views[i].text]),
  );
  const join = (lines: string[]) =>
    lines.map((line) => byLine.get(line) ?? line).join(", ");
  return {
    text: stats.length ? join(stats) : options.map(join).join(` ${separator} `),
    translated: views.every((view) => view.translated),
  };
}
