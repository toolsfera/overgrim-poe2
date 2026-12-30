import type { FilterBlock, FilterDocument, FilterVisuals } from "./types";
import { blockVisuals, quotedValues } from "./visuals";

/**
 * Bases com valor de venda que o próprio filtro já destaca: a seção "Economy Crafting
 * Bases" do NeverSink (que ele ajusta pelos preços), as de Orbe da Chance e as exóticas.
 */
export const RESALE_GROUPS = ["top", "good", "chance", "exotic"] as const;
export type ResaleGroupId = (typeof RESALE_GROUPS)[number];

export interface ResaleBase {
  baseType: string;
  group: ResaleGroupId;
  /** Nível do item a partir do qual entra neste grupo (1 = qualquer um). */
  minItemLevel: number;
  /** Nível menor em que ainda é destacada, num tier mais baixo. */
  alsoFrom?: number;
  visuals: FilterVisuals;
  /** `$type` do bloco, para o som da categoria. */
  type: string;
}

function groupOf({ type, tier = "" }: FilterBlock): ResaleGroupId | undefined {
  if (type === "endgame->normalcraft->economy") {
    return tier.endsWith("t1") ? "top" : "good";
  }

  if (type === "chancing") {
    return "chance";
  }

  // As "common" caem toda hora: destacadas, mas não por preço.
  if (type === "exoticbases" && !tier.startsWith("common")) {
    return "exotic";
  }

  return undefined;
}

function itemLevelOf(block: FilterBlock): number {
  for (const line of block.lines) {
    const match =
      !line.commented && /^ItemLevel\s+>=\s+(\d+)\s*$/.exec(line.text);

    if (match) {
      return Number(match[1]);
    }
  }

  return 1;
}

/** Uma entrada por base, no melhor grupo dela, na ordem dos grupos e do filtro. */
export function listResaleBases(doc: FilterDocument): ResaleBase[] {
  const found = new Map<string, ResaleBase>();

  for (const block of doc.items) {
    if (block.kind !== "block" || block.commented || block.action !== "Show") {
      continue;
    }

    const group = groupOf(block);
    const bases = block.lines.find(
      (line) => !line.commented && /^BaseType\s+==\s/.test(line.text),
    );

    if (!group || !bases) {
      continue;
    }

    const minItemLevel = itemLevelOf(block);

    for (const baseType of quotedValues(bases.text)) {
      const known = found.get(baseType);

      if (!known) {
        found.set(baseType, {
          baseType,
          group,
          minItemLevel,
          visuals: blockVisuals(block),
          type: block.type ?? "",
        });
        continue;
      }

      // No mesmo grupo o rótulo é igual: vale só o menor nível.
      if (group === known.group) {
        known.minItemLevel = Math.min(known.minItemLevel, minItemLevel);
      } else if (minItemLevel < (known.alsoFrom ?? known.minItemLevel)) {
        known.alsoFrom = minItemLevel;
      }
    }
  }

  return [...found.values()].sort(
    (left, right) =>
      RESALE_GROUPS.indexOf(left.group) - RESALE_GROUPS.indexOf(right.group),
  );
}
