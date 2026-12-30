import { hideBlock } from "./strictness";
import type {
  BaseMove,
  BodyLine,
  FilterBlock,
  FilterDocument,
  FilterOverrides,
  FilterVisuals,
  TierOverride,
  VisualOverride,
} from "./types";
import { quotedValues, readVisuals, visualLineTexts } from "./visuals";

type Overrides = Pick<FilterOverrides, "tiers" | "moves">;

export interface CustomizeResult {
  doc: FilterDocument;
  /** Chaves e movimentos que não puderam ser aplicados ao filtro atual. */
  orphans: string[];
}

/** Linhas visuais que o editor de visual controla (as demais ficam como estão). */
const EDITABLE_VISUALS = new Set([
  "SetFontSize",
  "SetTextColor",
  "SetBorderColor",
  "SetBackgroundColor",
  "PlayAlertSound",
  "PlayAlertSoundPositional",
  "PlayEffect",
  "MinimapIcon",
  "DisableDropSound",
]);

/**
 * Aplica as trocas do usuário (movimentos de base e ajustes por bloco) a um filtro.
 * Devolve um documento novo e as chaves que não existem mais no filtro.
 */
export function applyOverrides(
  doc: FilterDocument,
  overrides: Overrides,
): CustomizeResult {
  const orphans = new Set<string>();
  let blocks = indexBlocks(doc);

  for (const move of overrides.moves) {
    blocks = applyMove(blocks, move, orphans);
  }

  for (const [key, tier] of Object.entries(overrides.tiers)) {
    const block = blocks.get(key);

    if (!block) {
      orphans.add(key);
    } else {
      blocks.set(key, applyTier(block, tier));
    }
  }

  return { doc: rebuild(doc, blocks), orphans: [...orphans] };
}

function indexBlocks(doc: FilterDocument): Map<string, FilterBlock> {
  const map = new Map<string, FilterBlock>();

  for (const item of doc.items) {
    if (item.kind === "block" && !map.has(item.key)) {
      map.set(item.key, item);
    }
  }

  return map;
}

function rebuild(
  doc: FilterDocument,
  blocks: Map<string, FilterBlock>,
): FilterDocument {
  const seen = new Set<string>();
  return {
    ...doc,
    items: doc.items.map((item) => {
      if (item.kind === "text") {
        return item;
      }

      if (seen.has(item.key)) {
        return item;
      }

      seen.add(item.key);
      return blocks.get(item.key) ?? item;
    }),
  };
}

// --- movimentos de base ---

function baseTypeIndex(block: FilterBlock): number {
  return block.lines.findIndex(
    (line) => !line.commented && line.keyword === "BaseType",
  );
}

/** `BaseType == "A" "B"`: só listas exatas aceitam mover bases. */
export function isExactBaseLine(line: BodyLine | undefined): boolean {
  return !!line && /^BaseType\s+==\s/.test(line.text);
}

function quoteAll(values: string[]): string {
  return values.map((value) => `"${value}"`).join(" ");
}

function withBases(block: FilterBlock, index: number, bases: string[]) {
  const lines = block.lines.map((line, i) =>
    i === index ? { ...line, text: `BaseType == ${quoteAll(bases)}` } : line,
  );
  return { ...block, lines };
}

function commentBlock(block: FilterBlock): FilterBlock {
  return {
    ...block,
    commented: true,
    lines: block.lines.map((line) => ({ ...line, commented: true })),
  };
}

function uncommentBlock(block: FilterBlock): FilterBlock {
  return {
    ...block,
    commented: false,
    lines: block.lines.map((line) => ({ ...line, commented: false })),
  };
}

function applyMove(
  blocks: Map<string, FilterBlock>,
  move: BaseMove,
  orphans: Set<string>,
): Map<string, FilterBlock> {
  const from = blocks.get(move.from);
  const to = blocks.get(move.to);

  if (!from) {
    orphans.add(move.from);
  }

  if (!to) {
    orphans.add(move.to);
  }

  if (!from || !to) {
    return blocks;
  }

  const fromIndex = baseTypeIndex(from);
  const toIndex = baseTypeIndex(to);
  const fromBases = quotedValues(from.lines[fromIndex]?.text ?? "");

  // `BaseType "Omen "` (sem `==`) pega qualquer base com esse trecho no nome: virar lista
  // exata quebraria a regra que recebe os itens novos. E cada tipo tem os próprios tiers.
  if (
    from.type !== to.type ||
    !isExactBaseLine(from.lines[fromIndex]) ||
    !isExactBaseLine(to.lines[toIndex]) ||
    !fromBases.includes(move.baseType)
  ) {
    orphans.add(`${move.from}>${move.to}:${move.baseType}`);
    return blocks;
  }

  const remaining = fromBases.filter((base) => base !== move.baseType);
  const toBases = quotedValues(to.lines[toIndex].text);
  const merged = [...new Set([...toBases, move.baseType])].sort();
  const emptied = remaining.length === 0;
  const nextFrom = emptied
    ? commentBlock(from)
    : withBases(from, fromIndex, remaining);
  const next = new Map(blocks);
  next.set(move.from, nextFrom);
  next.set(move.to, withBases(to, toIndex, merged));
  return next;
}

/**
 * Acrescenta a troca de `from` para `to` à lista. A mesma base aparece em vários tipos e
 * tiers (raros, mágicos…), então só mudam os movimentos que a trouxeram para `from`;
 * voltar ao tier de origem desfaz. `native`: a base já é de `from` no filtro original.
 */
export function withBaseMove(
  moves: readonly BaseMove[],
  { baseType, from, to }: BaseMove,
  native: boolean,
): BaseMove[] {
  const next = moves
    .map((move) =>
      move.baseType === baseType && move.to === from ? { ...move, to } : move,
    )
    .filter((move) => move.from !== move.to);
  const arrived = moves.some(
    (move) => move.baseType === baseType && move.to === from,
  );
  const left = moves.some(
    (move) => move.baseType === baseType && move.from === from,
  );

  if (from !== to && !left && (native || !arrived)) {
    next.push({ baseType, from, to });
  }

  return next;
}

// --- ajustes por bloco ---

function applyTier(block: FilterBlock, tier: TierOverride): FilterBlock {
  let out = applyVisibility(block, tier.visible);

  if (tier.visuals) {
    out = applyVisuals(out, tier.visuals);
  }

  return out;
}

function applyVisibility(
  block: FilterBlock,
  visible: boolean | undefined,
): FilterBlock {
  if (visible === undefined) {
    return block;
  }

  if (!visible) {
    return hideBlock(block);
  }

  const shown = block.commented ? uncommentBlock(block) : block;
  return shown.action === "Hide" ? { ...shown, action: "Show" } : shown;
}

export function mergeVisuals(
  base: FilterVisuals,
  override: VisualOverride,
): FilterVisuals {
  const merged: Record<string, unknown> = { ...base };

  for (const [field, value] of Object.entries(override)) {
    if (value !== undefined) {
      merged[field] = value;
    }
  }

  const kept = Object.entries(merged).filter(([, value]) => value !== null);
  return Object.fromEntries(kept) as FilterVisuals;
}

function isEditableVisual(line: BodyLine): boolean {
  return !line.commented && EDITABLE_VISUALS.has(line.keyword);
}

function toLines(texts: string[]): BodyLine[] {
  return texts.map((text) => ({
    commented: false,
    keyword: text.split(/\s+/)[0],
    text,
  }));
}

function insertionPoint(lines: BodyLine[], firstVisual: number): number {
  if (firstVisual >= 0) {
    return firstVisual;
  }

  const cont = lines.findIndex(
    (line) => !line.commented && line.keyword === "Continue",
  );
  return cont >= 0 ? cont : lines.length;
}

/** Troca só as linhas visuais do bloco; som, efeito e ícone `null` saem. */
export function applyVisuals(
  block: FilterBlock,
  override: VisualOverride,
): FilterBlock {
  if (!Object.keys(override).length) {
    return block;
  }

  const merged = mergeVisuals(readVisuals(block.lines), override);
  const firstVisual = block.lines.findIndex(isEditableVisual);
  const rest = block.lines.filter((line) => !isEditableVisual(line));
  const index =
    firstVisual >= 0
      ? block.lines
          .slice(0, firstVisual)
          .filter((line) => !isEditableVisual(line)).length
      : insertionPoint(rest, -1);
  const lines = [
    ...rest.slice(0, index),
    ...toLines(visualLineTexts(merged)),
    ...rest.slice(index),
  ];
  return { ...block, lines };
}
