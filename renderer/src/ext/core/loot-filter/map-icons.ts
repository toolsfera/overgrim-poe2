import { blocksOf } from "./parse-filter";
import type { FilterBlock, FilterDocument } from "./types";
import { blockVisuals } from "./visuals";

/** As formas que o jogo desenha no mapa. Imagem própria ele não aceita (pathofexile.com/item-filter). */
export const MINIMAP_SHAPES = [
  "Circle",
  "Diamond",
  "Hexagon",
  "Square",
  "Star",
  "Triangle",
  "Cross",
  "Moon",
  "Raindrop",
  "Kite",
  "Pentagon",
  "UpsideDownHouse",
] as const;
export type MinimapShape = (typeof MINIMAP_SHAPES)[number];

export type MapSubject =
  | "currency"
  | "essence"
  | "omen"
  | "emotion"
  | "rune"
  | "fragment"
  | "waystone"
  | "unique"
  | "gem"
  | "jewel"
  | "gear"
  | "gold";

/** O que cai no chão, pelo `$type` do bloco: o começo mais específico vem antes. */
const SUBJECT_BY_TYPE: ReadonlyArray<[prefix: string, subject: MapSubject]> = [
  ["currency->essence", "essence"],
  ["currency->omen", "omen"],
  ["currency->emotions", "emotion"],
  ["currency->splinter", "fragment"],
  ["currency", "currency"],
  ["specialcurrency", "currency"],
  ["sockets", "rune"],
  ["maplike", "fragment"],
  ["fragments", "fragment"],
  ["miscmapitems", "fragment"],
  ["waystones", "waystone"],
  ["uniques", "unique"],
  ["gems", "gem"],
  ["jewels", "jewel"],
  ["gold", "gold"],
  ["ut", "gear"],
  ["rr", "gear"],
  ["exotic", "gear"],
  ["endgame", "gear"],
  ["chancing", "gear"],
  ["leveling", "gear"],
];

/** Uma forma para cada assunto; a cor e o tamanho continuam dizendo quanto vale. */
export const SUBJECT_SHAPES: Readonly<Record<MapSubject, MinimapShape>> = {
  currency: "Circle",
  essence: "Pentagon",
  omen: "Moon",
  emotion: "Raindrop",
  rune: "UpsideDownHouse",
  fragment: "Hexagon",
  waystone: "Square",
  unique: "Star",
  gem: "Triangle",
  jewel: "Kite",
  gear: "Diamond",
  gold: "Cross",
};
export const MAP_SUBJECTS = Object.keys(SUBJECT_SHAPES) as MapSubject[];

export type MapShapes = Partial<Record<MapSubject, MinimapShape>>;

/** `null`: o filtro ainda não conhece o item, e a marca dele fica como veio. */
export function mapSubjectOf(type: string | undefined): MapSubject | null {
  if (!type) {
    return null;
  }

  return (
    SUBJECT_BY_TYPE.find(([prefix]) => type.startsWith(prefix))?.[1] ?? null
  );
}

const ICON_LINE = /^(MinimapIcon\s+[0-2]\s+(\w+))\s+\w+\s*$/;
/** O NeverSink marca assim o item que a lista dele ainda não tem. */
const UNKNOWN_COLOR = "Pink";

function convert(block: FilterBlock, shapes: MapShapes): FilterBlock {
  const subject = mapSubjectOf(block.type);

  if (!subject) {
    return block;
  }

  const shape = shapes[subject] ?? SUBJECT_SHAPES[subject];
  let changed = false;
  const lines = block.lines.map((line) => {
    const [, icon, color] = ICON_LINE.exec(line.text.trim()) ?? [];

    if (!icon || color === UNKNOWN_COLOR) {
      return line;
    }

    changed = true;
    return { ...line, text: `${icon} ${shape}` };
  });
  return changed ? { ...block, lines } : block;
}

/** Troca só a forma das marcas do mapa, por assunto. */
export function applyMapIcons(
  doc: FilterDocument,
  shapes: MapShapes = {},
): FilterDocument {
  return {
    ...doc,
    items: doc.items.map((item) =>
      item.kind === "block" ? convert(item, shapes) : item,
    ),
  };
}

/** A cor mais comum de cada assunto que tem marca neste filtro. */
export function subjectMarks(doc: FilterDocument): Map<MapSubject, string> {
  const count = new Map<MapSubject, Map<string, number>>();

  for (const block of blocksOf(doc)) {
    const subject = mapSubjectOf(block.type);
    const color = blockVisuals(block).minimapIcon?.color;

    if (!subject || !color || color === UNKNOWN_COLOR) {
      continue;
    }

    const colors = count.get(subject) ?? new Map<string, number>();
    colors.set(color, (colors.get(color) ?? 0) + 1);
    count.set(subject, colors);
  }

  return new Map(
    [...count].map(([subject, colors]) => [
      subject,
      [...colors].sort((left, right) => right[1] - left[1])[0][0],
    ]),
  );
}
