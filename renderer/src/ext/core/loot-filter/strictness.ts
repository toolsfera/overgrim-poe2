import type {
  FilterBlock,
  FilterDocument,
  StrictnessLevel,
  StrictnessMarker,
} from "./types";
import { STRICTNESS_NAMES } from "./types";

/**
 * Limiar de `%D` e `%H` sem número: o bloco muda a partir do nível seguinte a este.
 * Conferido contra os 7 arquivos publicados (golden test).
 */
const BARE_THRESHOLD: Record<"D" | "H", number> = { D: 5, H: 5 };

/** Linhas que um bloco escondido perde (o NeverSink tira som, efeito e ícone). */
const DROPPED_WHEN_HIDDEN = new Set([
  "PlayAlertSound",
  "PlayAlertSoundPositional",
  "PlayEffect",
  "MinimapIcon",
  "CustomAlertSound",
  "CustomAlertSoundOptional",
]);

/**
 * Aplica um nível de rigor (0 = Soft … 6 = Uber+) ao filtro SOFT, como o NeverSink
 * gera os arquivos publicados: `%Dn` comenta o bloco quando o nível passa de n e
 * `%Hn` troca `Show` por `Hide`. Devolve um documento novo.
 */
export function applyStrictness(
  soft: FilterDocument,
  level: StrictnessLevel,
): FilterDocument {
  return {
    ...soft,
    items: soft.items.map((item) => {
      if (item.kind === "text") {
        return withTypeLine(item, level);
      }

      return applyToBlock(item, level);
    }),
  };
}

type Step = "keep" | "mute" | "apply";

function stepFor(marker: StrictnessMarker, level: number): Step {
  if (marker.kind === "R") {
    return "keep";
  }

  const threshold = marker.level ?? BARE_THRESHOLD[marker.kind];

  if (level <= threshold) {
    return "keep";
  }

  if (marker.soft && level === threshold + 1) {
    return "mute";
  }

  return "apply";
}

function applyToBlock(block: FilterBlock, level: number): FilterBlock {
  if (!block.marker || block.commented) {
    return block;
  }

  const step = stepFor(block.marker, level);

  if (step === "keep") {
    return block;
  }

  const muted = block.marker.soft ? muteBlock(block) : block;

  if (step === "mute") {
    return muted;
  }

  if (block.marker.kind === "D") {
    return commentBlock(muted);
  }

  return hideBlock(muted);
}

function commentBlock(block: FilterBlock): FilterBlock {
  return {
    ...block,
    commented: true,
    lines: block.lines.map((line) => ({ ...line, commented: true })),
  };
}

/** Tira som, efeito e ícone, mantendo o bloco visível. */
export function muteBlock(block: FilterBlock): FilterBlock {
  return {
    ...block,
    lines: block.lines.filter((line) => !DROPPED_WHEN_HIDDEN.has(line.keyword)),
  };
}

/** `Show` vira `Hide` e o bloco perde som, efeito e ícone. */
export function hideBlock(block: FilterBlock): FilterBlock {
  if (block.action === "Hide") {
    return block;
  }

  return { ...muteBlock(block), action: "Hide" };
}

function withTypeLine<T extends { lines: string[] }>(
  chunk: T,
  level: StrictnessLevel,
): T {
  if (!chunk.lines.some((line) => line.startsWith("# TYPE:"))) {
    return chunk;
  }

  return {
    ...chunk,
    lines: chunk.lines.map((line) =>
      line.startsWith("# TYPE:")
        ? line.replace(/^(# TYPE:\s+)\S+/, `$1${STRICTNESS_NAMES[level]}`)
        : line,
    ),
  };
}
