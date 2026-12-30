import { computed, type Ref } from "vue";
import type { BaseItem } from "../../../core/reference/bases";
import type { CommunityCraftingBases } from "../../../core/reference/crafting-bases";
import { useToolStorage } from "../../../adapters/host/tool-storage";
import { selectedBuild } from "../../build-checker/selected-build";
import { useItemClassName } from "../../crafting/item-classes";
import { basesState as state } from "../bases-store";
import type { BaseRow } from "./use-base-rows";

/** O rascunho do filtro de loot: as bases marcadas, o nível do item e o que vai para a IA. */
export function useFilterDraft(
  all: Ref<BaseItem[]>,
  community: Ref<CommunityCraftingBases | undefined>,
  rows: Ref<BaseRow[]>,
) {
  const filterDraft = useToolStorage<{
    names: string[];
    level?: number | "";
  }>("crafting-base-filter", { names: [] });
  const className = useItemClassName();

  const knownBases = computed(
    () => new Set(all.value.map((base) => base.name)),
  );
  const selectedBases = computed(() =>
    Array.isArray(filterDraft.value?.names)
      ? [
          ...new Set(
            filterDraft.value.names.filter((name) =>
              knownBases.value.has(name),
            ),
          ),
        ]
      : [],
  );
  const selectedSet = computed(() => new Set(selectedBases.value));
  const filterLevel = computed(
    () => filterDraft.value?.level ?? community.value?.itemLevel ?? "",
  );
  const suggestedBases = computed(() =>
    rows.value
      .filter(
        (row) => row.craftingPriority && !selectedSet.value.has(row.base.name),
      )
      .map((row) => row.base.name),
  );
  const classLabel = computed(() => className(state.itemClass));
  const filterContext = computed(() => {
    if (!rows.value.length && !selectedBases.value.length) {
      return null;
    }

    const analysis = selectedBuild.value;
    return {
      itemClass: classLabel.value,
      minItemLevel: filterLevel.value,
      community: community.value?.source,
      selectedBases: selectedBases.value,
      build: analysis && {
        level: analysis.character.level,
        className: analysis.character.className,
        ascendancy: analysis.character.ascendancy,
        guide: analysis.slots,
      },
      candidates: [...rows.value]
        .sort(
          (left, right) =>
            Number(
              Boolean(
                right.craftingPriority ||
                selectedSet.value.has(right.base.name),
              ),
            ) -
            Number(
              Boolean(
                left.craftingPriority || selectedSet.value.has(left.base.name),
              ),
            ),
        )
        .slice(0, 24)
        .map(({ base, craftingPriority }) => ({
          name: base.name,
          requiredCharacterLevel: base.level,
          stats: base.stats,
          implicits: base.implicits,
          communityPriority: craftingPriority,
        })),
    };
  });

  function setFilterBases(names: string[]) {
    filterDraft.value = { ...filterDraft.value, names };
  }

  function setFilterLevel(level: number | "") {
    filterDraft.value = { names: selectedBases.value, level };
  }

  function toggleFilterBase(name: string) {
    setFilterBases(
      selectedSet.value.has(name)
        ? selectedBases.value.filter((base) => base !== name)
        : [...selectedBases.value, name],
    );
  }

  function addSuggested() {
    setFilterBases([...selectedBases.value, ...suggestedBases.value]);
  }

  return {
    selectedBases,
    selectedSet,
    filterLevel,
    suggestedBases,
    classLabel,
    filterContext,
    setFilterBases,
    setFilterLevel,
    toggleFilterBase,
    addSuggested,
  };
}
