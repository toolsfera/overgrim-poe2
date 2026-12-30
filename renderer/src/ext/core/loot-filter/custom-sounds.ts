import { LOOT_FILTER_SOUND_FOLDER } from "@ipc/ext/loot-filter";
import type { FilterBlock, FilterDocument } from "./types";

/** Subpasta, ao lado do `.filter`, onde o app grava os sons próprios. */
export const SOUND_FOLDER = LOOT_FILTER_SOUND_FOLDER;

/** Som do NeverSink para o tier S; nele o arquivo depende da categoria. */
const TOP_SOUND_ID = 6;

export type TopSound = "currency" | "unique" | "gem" | "key";

/** Categoria do tier S pelo `$type` do bloco (uniques, gems, mapas/chaves; o resto é moeda). */
export function topSoundOf(type: string | null | undefined): TopSound {
  const t = type ?? "";

  if (t.startsWith("uniques")) {
    return "unique";
  }

  if (t.startsWith("gems")) {
    return "gem";
  }

  if (t.startsWith("maplike") || t.startsWith("miscmapitems")) {
    return "key";
  }

  return "currency";
}

/** Som genérico do NeverSink ("item interessante"); nele o arquivo depende do tipo do item. */
const CATEGORY_SOUND_ID = 3;

export type CategorySound = "gear" | "unique" | "exotic" | "gem" | "relic";

const CATEGORY_BY_TYPE: Record<string, CategorySound> = {
  ut: "gear",
  uniques: "unique",
  exotic: "exotic",
  exoticmods: "exotic",
  exoticbases: "exotic",
  gems: "gem",
  jewels: "gem",
  relics: "relic",
  questlikeexception: "relic",
  artifact: "relic",
};

/** Categoria do som 3 pelo primeiro segmento do `$type` (`ut->magic` vira gear); null fica no ec-03. */
export function categorySoundOf(
  type: string | null | undefined,
): CategorySound | null {
  return CATEGORY_BY_TYPE[(type ?? "").split("->")[0]] ?? null;
}

/** Nome do arquivo do som `id` (1–16) num bloco do tipo `type`. */
export function customSoundFile(id: number, type?: string | null): string {
  if (id === TOP_SOUND_ID) {
    return `top-${topSoundOf(type)}.mp3`;
  }

  const category = id === CATEGORY_SOUND_ID ? categorySoundOf(type) : null;

  if (category) {
    return `cat-${category}.mp3`;
  }

  return `ec-${String(id).padStart(2, "0")}.mp3`;
}

/** Todos os arquivos que o filtro pode citar (para copiar e conferir). */
export const CUSTOM_SOUND_FILES: string[] = [
  ...Array.from({ length: 16 }, (_, i) => i + 1)
    .filter((id) => id !== TOP_SOUND_ID)
    .map((id) => customSoundFile(id)),
  ...(["currency", "unique", "gem", "key"] as const).map(
    (key) => `top-${key}.mp3`,
  ),
  ...(["gear", "unique", "exotic", "gem", "relic"] as const).map(
    (key) => `cat-${key}.mp3`,
  ),
];

const SOUND_LINE = /^PlayAlertSound(?:Positional)?\s+(\d+)(?:\s+(\d+))?\s*$/;

function convertBlock(block: FilterBlock): FilterBlock {
  let changed = false;
  const lines = block.lines.map((line) => {
    const match = SOUND_LINE.exec(line.text.trim());

    if (!match) {
      return line;
    }

    changed = true;
    const file = `${SOUND_FOLDER}/${customSoundFile(Number(match[1]), block.type)}`;
    const volume = match[2] ?? "100";
    return {
      ...line,
      keyword: "CustomAlertSound",
      text: `CustomAlertSound "${file}" ${volume}`,
    };
  });
  return changed ? { ...block, lines } : block;
}

/**
 * Troca os sons do jogo (`PlayAlertSound N V`) pelos sons próprios do app
 * (`CustomAlertSound "Overgrim/ec-NN.mp3" V`). No tier S (som 6) e no som 3,
 * o arquivo depende da categoria do item.
 */
export function applyCustomSounds(doc: FilterDocument): FilterDocument {
  return {
    ...doc,
    items: doc.items.map((item) =>
      item.kind === "block" ? convertBlock(item) : item,
    ),
  };
}
