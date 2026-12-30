import { isExactBaseLine } from "./customize";
import { blocksOf } from "./parse-filter";
import type { FilterBlock, FilterDocument, FilterVisuals } from "./types";
import { tierRule, type TierRule } from "./tier-rule";
import { blockVisuals } from "./visuals";

/** Uma linha da aba Personalizar: um bloco do filtro (um tier). */
export interface CatalogTier {
  key: string;
  tier: string;
  /** Mostrado no jogo (não comentado e `Show`/`Minimal`). */
  visible: boolean;
  /** Comentado pelo rigor (não existe no filtro final). */
  disabled: boolean;
  visuals: FilterVisuals;
  /** Valores de `BaseType ==` (vazio quando o bloco casa por classe ou outra regra). */
  bases: string[];
  /** As bases são uma lista exata (`==`): dá para tirar e pôr bases neste tier. */
  movable: boolean;
  /** Valores de `Class` do bloco. */
  classes: string[];
  /** Tudo que a regra exige, para mostrar em texto. */
  rule: TierRule;
}

export interface CatalogType {
  /** `currency`, `leveling->rare->weapons`… */
  type: string;
  tiers: CatalogTier[];
}

export interface CatalogSection {
  /** Código `NNNN` de `[[NNNN]]`. */
  code: string;
  title: string;
  types: CatalogType[];
}

const SECTION_TITLE = /^# \[\[(\d+)\]\] (.+)$/;

/** Títulos das seções `[[NNNN]]`, pela primeira vez que aparecem (o índice do topo). */
export function sectionTitles(doc: FilterDocument): Map<string, string> {
  const titles = new Map<string, string>();

  for (const item of doc.items) {
    if (item.kind !== "text") {
      continue;
    }

    for (const line of item.lines) {
      const match = SECTION_TITLE.exec(line);

      if (match && !titles.has(match[1])) {
        titles.set(match[1], match[2].trim());
      }
    }
  }

  return titles;
}

export function catalogTier(block: FilterBlock): CatalogTier {
  const rule = tierRule(block);
  return {
    key: block.key,
    tier: block.tier ?? block.key,
    visible: !block.commented && block.action !== "Hide",
    disabled: block.commented,
    visuals: blockVisuals(block),
    bases: rule.bases,
    movable: isExactBaseLine(
      block.lines.find(
        (line) => !line.commented && line.keyword === "BaseType",
      ),
    ),
    classes: rule.classes,
    rule,
  };
}

/**
 * Agrupa os blocos com `$type` por seção e tipo, na ordem do arquivo. É a árvore
 * da aba Personalizar (seção → tipo → tiers).
 */
export function buildCatalog(doc: FilterDocument): CatalogSection[] {
  const titles = sectionTitles(doc);
  const sections: CatalogSection[] = [];

  for (const block of blocksOf(doc)) {
    if (!block.type) {
      continue;
    }

    let section = sections.find((section) => section.code === block.section);

    if (!section) {
      section = {
        code: block.section,
        title: titles.get(block.section) ?? block.section,
        types: [],
      };
      sections.push(section);
    }

    let type = section.types.find((t) => t.type === block.type);

    if (!type) {
      type = { type: block.type, tiers: [] };
      section.types.push(type);
    }

    type.tiers.push(catalogTier(block));
  }

  return sections;
}
