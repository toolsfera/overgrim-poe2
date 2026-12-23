import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localUniqueName,
  uniqueCatalog,
} from "../../adapters/ee2-data/known-uniques";
import {
  filterClassOfBase,
  localizedBaseName,
} from "../../adapters/ee2-data/weapon-class";
import { normalizeSearchText } from "../../core/crafting/guide-search";
import type { CatalogSection } from "../../core/loot-filter/catalog";
import { equipmentBases } from "./base-catalog";

/** Algo que pode cair no chão, para perguntar ao filtro o que ele faz. */
export interface TestDrop {
  id: string;
  kind: "gear" | "unique" | "other";
  name: string;
  /** Nome em inglês, quando a tela está em outro idioma. */
  english: string;
  baseType: string;
  itemClass: string;
  icon?: string;
  haystack: string;
}

const drop = (
  base: Omit<TestDrop, "id" | "haystack" | "english">,
  ref: string,
): TestDrop => ({
  ...base,
  id: `${base.kind}:${ref}`,
  english: ref === base.name ? "" : ref,
  haystack: normalizeSearchText(`${base.name} ${ref}`),
});

/**
 * Tudo que dá para testar: equipamentos e únicos dos dados do jogo, e moedas, runas, chaves e
 * afins tirados das regras do próprio filtro (é ele que diz a classe de cada um).
 */
export function testDrops(sections: readonly CatalogSection[]): TestDrop[] {
  const out = new Map<string, TestDrop>();
  const add = (entry: TestDrop) => {
    if (!out.has(entry.id)) out.set(entry.id, entry);
  };
  for (const base of equipmentBases()) {
    add(
      drop(
        {
          kind: "gear",
          name: base.name,
          baseType: base.baseType,
          itemClass: base.itemClass,
          icon: itemIcon(base.baseType),
        },
        base.baseType,
      ),
    );
  }
  for (const unique of uniqueCatalog().known) {
    const baseType = unique.bases[0];
    const itemClass = baseType && filterClassOfBase(baseType);
    if (!itemClass) continue;
    add(
      drop(
        {
          kind: "unique",
          name: localUniqueName(unique.name),
          baseType,
          itemClass,
          icon: uniqueIcon(unique.name),
        },
        unique.name,
      ),
    );
  }
  for (const section of sections) {
    for (const { tiers } of section.types) {
      for (const { bases, classes } of tiers) {
        // Com várias classes, só dá para ter certeza da de moeda: o resto é equipamento.
        const itemClass =
          classes.length === 1
            ? classes[0]
            : classes.find((name) => name === "Stackable Currency");
        if (!itemClass) continue;
        for (const baseType of bases) {
          if (out.has(`gear:${baseType}`)) continue;
          add(
            drop(
              {
                kind: "other",
                name: localizedBaseName(baseType),
                baseType,
                itemClass,
                icon: itemIcon(baseType),
              },
              baseType,
            ),
          );
        }
      }
    }
  }
  return [...out.values()];
}
