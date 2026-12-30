import { markupToPlainText } from "./markup";

/**
 * Recomendações de um slot extraídas do texto livre do guia.
 *
 * Segue a convenção do Maxroll: primeira linha com a base recomendada,
 * depois um bloco "Stat Priority" com itens numerados. Outros sites podem
 * escrever texto livre; nesse caso `priorities` volta vazio.
 */
export interface SlotRecommendation {
  /** Ex.: `Lattice Sandals`. */
  baseType?: string;
  /** Ex.: `Int` em "Lattice Sandals (Int Base)". */
  attributeHint?: string;
  priorities: StatPriority[];
  /** Única que o guia pede para o lugar (ex.: `Enfolding Dawn`). */
  uniqueName?: string;
}

export interface StatPriority {
  /** 1 = mais importante. */
  rank: number;
  /** Texto como está no guia, sem marcação. */
  text: string;
  /**
   * Texto normalizado no formato de stat do EE2: números e faixas viram `#`,
   * sem o prefixo `Pseudo`, sem `+` inicial e sem o sufixo `(local)`.
   * Ex.: "Pseudo +#% total Resistance" → "#% total Resistance".
   */
  template: string;
  isPseudo: boolean;
  isLocal: boolean;
  /** Faixas de roll citadas no texto, na ordem, ex.: "(10-20)%" → { min: 10, max: 20 }. */
  ranges: Array<{ min: number; max: number }>;
}

const PRIORITY_HEADER = /^stat priority$/i;
const SEPARATOR = /^-+$/;
const NUMBERED_LINE = /^(\d+)\.\s+(.+)$/;
const BASE_WITH_HINT = /^(.+?)\s*\(([\w/]+) Base\)$/;

export function extractSlotRecommendation(
  noteText: string,
): SlotRecommendation {
  const lines = markupToPlainText(noteText)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const headerIndex = lines.findIndex((line) => PRIORITY_HEADER.test(line));
  const priorityLines = headerIndex === -1 ? [] : lines.slice(headerIndex + 1);

  // Com o bloco de prioridades, a base é a primeira linha. Sem ele, só uma nota
  // de linha única (ex.: "Staunching Charm") é tratada como base; texto livre não.
  const hasBaseLine =
    headerIndex > 0 || (headerIndex === -1 && lines.length === 1);
  const baseLine = hasBaseLine ? lines[0] : undefined;

  return {
    ...parseBaseLine(baseLine),
    priorities: priorityLines
      .filter((line) => !SEPARATOR.test(line))
      .map((line) => NUMBERED_LINE.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => parseStatPriority(Number(match[1]), match[2])),
  };
}

function parseBaseLine(
  line: string | undefined,
): Pick<SlotRecommendation, "baseType" | "attributeHint"> {
  if (!line) {
    return {};
  }

  const withHint = BASE_WITH_HINT.exec(line);

  if (withHint) {
    return { baseType: withHint[1], attributeHint: withHint[2] };
  }

  return { baseType: line };
}

export function parseStatPriority(rank: number, text: string): StatPriority {
  let template = text;

  const isPseudo = /^pseudo\s+/i.test(template);
  template = template.replace(/^pseudo\s+/i, "");

  const isLocal = /\s*\(local\)$/i.test(template);
  template = template.replace(/\s*\(local\)$/i, "");

  const ranges: StatPriority["ranges"] = [];
  template = template.replace(
    /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g,
    (_, min: string, max: string) => {
      ranges.push({ min: Number(min), max: Number(max) });
      return "#";
    },
  );

  // Números soltos (ex.: "+100 to Spirit") também viram `#`.
  template = template.replace(/(?<![\w#])\d+(?:\.\d+)?(?![\w#])/g, "#");
  template = template.replace(/^\+/, "");

  return { rank, text, template, isPseudo, isLocal, ranges };
}
