import { computed, type Ref } from "vue";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { catalogTier, sectionTitles } from "../../core/loot-filter/catalog";
import { simulateItem } from "../../core/loot-filter/simulate";
import {
  STRICTNESS_NAMES,
  type FilterBlock,
  type FilterItem,
  type StrictnessLevel,
} from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import { filterSections } from "./filter-classes";
import {
  documentAtStrictness,
  generated,
  overrides,
  setTierOverride,
} from "./loot-filter-store";
import type { TestDrop } from "./test-drops";
import { useTierLabel } from "./tier-label";

interface FilterTest {
  chosen: Readonly<Ref<TestDrop | undefined>>;
  /** Item colado do jogo: vale o que está escrito nele. */
  pasted: Readonly<Ref<FilterItem | undefined>>;
  rarity: Readonly<Ref<FilterItem["rarity"]>>;
  stack: Readonly<Ref<number>>;
  areaLevel: Readonly<Ref<number>>;
}

/** O que o filtro faz com o item em teste: se aparece, por qual regra e em que rigor some. */
export function useFilterAnswer({
  chosen,
  pasted,
  rarity,
  stack,
  areaLevel,
}: FilterTest) {
  const { locale } = useExtI18n();
  const labelOf = useTierLabel();

  const item = computed((): FilterItem | undefined => {
    if (pasted.value) {
      return { ...pasted.value, areaLevel: areaLevel.value };
    }

    const drop = chosen.value;
    return (
      drop && {
        baseType: drop.baseType,
        itemClass: drop.itemClass,
        rarity:
          drop.kind === "unique"
            ? "Unique"
            : drop.kind === "gear"
              ? rarity.value
              : "Normal",
        areaLevel: areaLevel.value,
        itemLevel: areaLevel.value,
        stackSize: Math.max(1, Math.round(Number(stack.value) || 1)),
        quality: 0,
        sockets: 0,
        identified: false,
        mirrored: false,
        corrupted: false,
      }
    );
  });
  const result = computed(() =>
    item.value && generated.value
      ? simulateItem(generated.value.doc, item.value)
      : undefined,
  );
  const hidden = computed(() => result.value?.action === "Hide");
  const hasMarks = computed(() => {
    const visuals = result.value?.visuals;
    return Boolean(visuals?.sound ?? visuals?.effect ?? visuals?.minimapIcon);
  });
  /** No chão, o único só mostra a base; moeda empilhada mostra a quantidade. */
  const groundName = computed(() => {
    if (!item.value) {
      return "";
    }

    const name = localizedBaseName(item.value.baseType);
    const count = item.value.stackSize ?? 1;
    return count > 1 ? `${count}x ${name}` : name;
  });

  const byLevel = computed(() => {
    const drop = item.value;

    if (!drop) {
      return [];
    }

    return STRICTNESS_NAMES.flatMap((_, index) => {
      const level = index as StrictnessLevel;
      const doc =
        level === overrides.value.strictness
          ? generated.value?.doc
          : documentAtStrictness(level);
      return doc
        ? [{ level, hidden: simulateItem(doc, drop).action === "Hide" }]
        : [];
    });
  });

  const titles = computed(() =>
    generated.value ? sectionTitles(generated.value.doc) : new Map(),
  );

  function describe(block: FilterBlock): string {
    const section =
      (locale.value === "pt" ? filterSections[block.section] : undefined) ??
      titles.value.get(block.section) ??
      block.section;

    if (!block.type) {
      return section;
    }

    const { sample, text } = labelOf(catalogTier(block), item.value?.baseType);
    return `${section}: ${sample}, ${text}`;
  }

  const decided = computed(() => {
    const block = result.value?.decidedBy;
    return block ? describe(block) : "";
  });
  /** Só regra com nome próprio guarda ajuste; as soltas mudam de lugar entre versões. */
  const canChange = computed(() => Boolean(result.value?.decidedBy?.type));

  function toggleRule() {
    const key = result.value?.decidedBy?.key;

    if (key) {
      setTierOverride(key, { visible: hidden.value });
    }
  }

  return {
    item,
    result,
    hidden,
    hasMarks,
    groundName,
    byLevel,
    decided,
    canChange,
    toggleRule,
  };
}
