import {
  isVisualKeyword,
  type FilterBlock,
  type FilterDocument,
  type MarketProtection,
} from "./types";
import { quotedValues } from "./visuals";

/** Um item com preço na liga. */
export interface PricedItem {
  name: string;
  divine: number;
  /** Base em que o único cai; sem ela, o item cai com o próprio nome. */
  base?: string;
}

export type MarketTargets = Required<Omit<MarketProtection, "league">>;

export const DEFAULT_MIN_DIVINE = 10;
/** Quem já está protegido só sai quando cai bem abaixo do mínimo: o preço oscila todo dia. */
const KEEP_FACTOR = 0.7;

/** O que proteger: tudo a partir de `min`, e o que já estava protegido e caiu só um pouco. */
export function marketTargets(
  priced: readonly PricedItem[],
  min: number,
  current?: Partial<MarketTargets>,
): MarketTargets {
  const bases = new Set<string>();
  const items = new Set<string>();

  for (const { name, base, divine } of priced) {
    const kept = base
      ? current?.bases?.includes(base)
      : current?.items?.includes(name);

    if (divine < (kept ? min * KEEP_FACTOR : min)) {
      continue;
    }

    if (base) {
      bases.add(base);
    } else {
      items.add(name);
    }
  }

  return { bases: [...bases].sort(), items: [...items].sort() };
}

export function sameTargets(
  left: Partial<MarketTargets> | undefined,
  right: MarketTargets,
): boolean {
  const key = (list: readonly string[] = []) => list.join("\n");
  return (
    key(left?.bases) === key(right.bases) &&
    key(left?.items) === key(right.items)
  );
}

/** A lista exata de bases do bloco e quais nomes procurados estão nela. */
function matchBlock(block: FilterBlock, targets: MarketTargets) {
  const lines = block.lines.filter(
    (line) => block.commented || !line.commented,
  );
  const bases = lines.filter((line) => line.keyword === "BaseType");

  if (
    bases.length !== 1 ||
    !/^BaseType\s+==\s/.test(bases[0].text) ||
    lines.some((line) => line.keyword === "Continue")
  ) {
    return undefined;
  }

  const wanted = block.type === "uniques" ? targets.bases : targets.items;

  if (!wanted.length) {
    return undefined;
  }

  const names = quotedValues(bases[0].text).filter((value) =>
    wanted.includes(value),
  );
  return names.length ? { base: bases[0], names } : undefined;
}

/**
 * Quais itens o filtro esconderia: vale a primeira regra que lista o nome sem pedir mais
 * nada (nível, encaixes…).
 */
export function hiddenByFilter(
  doc: FilterDocument | undefined,
  targets: MarketTargets,
): { bases: Set<string>; items: Set<string> } {
  const hidden = { bases: new Set<string>(), items: new Set<string>() };
  const seen = { bases: new Set<string>(), items: new Set<string>() };

  for (const block of doc?.items ?? []) {
    if (block.kind !== "block" || block.commented) {
      continue;
    }

    const match = matchBlock(block, targets);
    const plain = block.lines.every(
      (line) =>
        line.commented ||
        isVisualKeyword(line.keyword) ||
        ["BaseType", "Rarity", "Class"].includes(line.keyword),
    );

    if (!match || !plain) {
      continue;
    }

    const kind = block.type === "uniques" ? "bases" : "items";

    for (const name of match.names) {
      if (!seen[kind].has(name) && block.action === "Hide") {
        hidden[kind].add(name);
      }

      seen[kind].add(name);
    }
  }

  return hidden;
}

/**
 * Mostra os itens caros no ponto em que o rigor os esconderia, com o visual que o filtro dá
 * a eles no rigor mais solto. Os outros itens da mesma regra continuam escondidos.
 */
export function protectMarketItems(
  doc: FilterDocument,
  source: FilterDocument,
  protection: Partial<MarketTargets>,
  /** Regras em que não se mexe (o usuário mandou esconder). */
  keepHidden: (block: FilterBlock) => boolean = () => false,
): FilterDocument {
  const targets = {
    bases: protection.bases ?? [],
    items: protection.items ?? [],
  };

  if (!targets.bases.length && !targets.items.length) {
    return doc;
  }

  const originals = new Map(
    source.items.flatMap((block) =>
      block.kind === "block" ? [[block.key, block] as const] : [],
    ),
  );
  return {
    ...doc,
    items: doc.items.flatMap((block): FilterDocument["items"] => {
      if (block.kind !== "block") {
        return [block];
      }

      if (!block.commented && block.action === "Show") {
        return [block];
      }

      if (keepHidden(block)) {
        return [block];
      }

      const original = originals.get(block.key);

      if (!original || original.commented || original.action !== "Show") {
        return [block];
      }

      const match = matchBlock(block, targets);

      if (!match) {
        return [block];
      }

      const names = match.names.map((name) => `"${name}"`).join(" ");
      const protectedBlock: FilterBlock = {
        ...original,
        key: `ec-market|${block.key}`,
        headerRest: " # Overgrim: always show",
        lines: [
          ...block.lines
            .filter((line) => block.commented || !line.commented)
            .filter((line) => !isVisualKeyword(line.keyword))
            .map((line) => ({
              ...line,
              commented: false,
              text: line === match.base ? `BaseType == ${names}` : line.text,
            })),
          ...original.lines.filter(
            (line) => !line.commented && isVisualKeyword(line.keyword),
          ),
        ],
      };
      return [protectedBlock, block];
    }),
  };
}
