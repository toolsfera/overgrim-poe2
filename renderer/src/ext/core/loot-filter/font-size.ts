import type { FilterDocument } from "./types";

/** Tamanho de fonte uniforme no jogo: todos em `normal`, os mais raros em `top`. */
export const UNIFORM_FONT = { normal: 28, top: 36 } as const;

/** No NeverSink, 45 marca os tiers mais raros (S/A, únicos T1/T2, gemas 20…). */
const NEVERSINK_TOP_SIZE = 45;

function uniformSize(size: number): number {
  return size >= NEVERSINK_TOP_SIZE ? UNIFORM_FONT.top : UNIFORM_FONT.normal;
}

/** Troca todo `SetFontSize` por 28, ou 36 onde o NeverSink usa 45. */
export function applyUniformFontSize(doc: FilterDocument): FilterDocument {
  return {
    ...doc,
    items: doc.items.map((item) => {
      if (item.kind !== "block") {
        return item;
      }

      if (!item.lines.some((line) => line.keyword === "SetFontSize")) {
        return item;
      }

      return {
        ...item,
        lines: item.lines.map((line) => {
          if (line.keyword !== "SetFontSize") {
            return line;
          }

          const size = Number(line.text.trim().split(/\s+/)[1]);

          if (!Number.isFinite(size)) {
            return line;
          }

          return { ...line, text: `SetFontSize ${uniformSize(size)}` };
        }),
      };
    }),
  };
}
