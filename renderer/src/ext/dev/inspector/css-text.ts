/** Uma mudança feita à mão no inspetor. */
export interface StyleChange {
  selector: string;
  /** Arquivo do componente, quando o Vue sabe. */
  file: string;
  prop: string;
  before: string;
  value: string;
}

/** Aumenta ou diminui o número em que o cursor está: "8px 12px" na posição 6 vira "8px 13px". */
export function nudge(text: string, caret: number, by: number): string {
  for (const match of text.matchAll(/-?\d*\.?\d+/g)) {
    const end = match.index + match[0].length;
    if (caret < match.index || caret > end) continue;
    const next = Math.round((Number(match[0]) + by) * 100) / 100;
    return text.slice(0, match.index) + next + text.slice(end);
  }
  return text;
}

/** As mudanças como CSS, com o arquivo e o valor de antes, para colar no chat ou no código. */
export function changesAsCss(changes: readonly StyleChange[]): string {
  const blocks = new Map<string, StyleChange[]>();
  for (const change of changes) {
    const key = `/* ${change.file || "componente desconhecido"} */\n${change.selector}`;
    blocks.set(key, [...(blocks.get(key) ?? []), change]);
  }
  return [...blocks]
    .map(
      ([head, list]) =>
        `${head} {\n${list
          .map(
            ({ prop, value, before }) =>
              `  ${prop}: ${value}; /* antes: ${before} */`,
          )
          .join("\n")}\n}`,
    )
    .join("\n\n");
}
