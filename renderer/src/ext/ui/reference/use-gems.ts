import { computed, ref, toRef, watch } from "vue";
import {
  filterGems,
  gemAttribute,
  gemToCut,
  sortGems,
  type Gem,
  type GemAttribute,
  type GemKind,
} from "../../core/reference/gems";
import { supportsFor } from "../../core/reference/gem-support";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import {
  gemIcon,
  genericGemIcon,
  isKnownGem,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import { useItemClassName } from "../crafting/item-classes";
import { useSort } from "../composables/sort";
import { gemsState as state } from "./gems-store";
import { useGemTagName } from "./gem-tags";
import { useGemCut } from "./gem-cut";
import { gemUse } from "./gem-use";

/** Linhas desenhadas por vez. */
export const PAGE = 120;
const KINDS: (GemKind | null)[] = [null, "skill", "support"];
const ATTRIBUTES: (GemAttribute | null)[] = [null, "str", "dex", "int"];
const ATTRIBUTE_COLOR: Record<GemAttribute, string> = {
  str: "var(--ext-attr-str)",
  dex: "var(--ext-attr-dex)",
  int: "var(--ext-attr-int)",
};

/** A lista de gemas com filtros, busca, ordem e o quanto dela já está na tela. */
export function useGems() {
  const { t } = useExtI18n();
  const all = ref<Gem[]>([]);
  const error = ref<string | null>(null);
  const query = toRef(state, "query");
  const limit = ref(PAGE);
  const className = useItemClassName();

  loadGems()
    .then((result) =>
      result.match(
        // Só gemas de verdade: o PoB lista junto habilidades de ascendência.
        (list) => (all.value = list.filter((gem) => isKnownGem(gem.name))),
        (reason) => (error.value = reason),
      ),
    )
    .catch((failure: unknown) => (error.value = String(failure)));

  const tagName = useGemTagName();
  const { groups } = useGemCut();

  const views = computed(() =>
    sortGems(all.value, (gem) => localGemName(gem.name)).map((gem) => {
      const label = localGemName(gem.name);
      const tags = gem.tags.map(tagName);
      const weapons = gem.weapons.map(className);
      const cut = gemToCut(gem.name);
      return {
        gem,
        label,
        description: localGemDescription(gem.name) ?? gem.description,
        groups: groups(gem),
        cutAs: cut === gem.name ? "" : localGemName(cut),
        icon: gemIcon(gem.name) ?? genericGemIcon(gem.support),
        genericIcon: !gemIcon(gem.name),
        attribute: gemAttribute(gem),
        kind: t(`reference.gems.kinds.${gem.support ? "support" : "skill"}`),
        tags: tags.join(", "),
        weapons: weapons.join(", "),
        haystack: searchHaystack([
          label,
          gem.name,
          ...gem.tags,
          ...tags,
          ...weapons,
          gem.description ?? "",
          localGemDescription(gem.name) ?? "",
          groups(gem),
          // Quem procura "Vincular Espectro" também quer ver o Espectro.
          cut,
          localGemName(cut),
        ]),
      };
    }),
  );

  /** Habilidade escolhida em "suportes que servem" (do price check ou do build checker). */
  const skillFilter = computed(() => {
    const gem = state.supportsFor
      ? all.value.find(
          (group) => group.name === state.supportsFor && !group.support,
        )
      : undefined;
    return gem
      ? {
          gem,
          label: localGemName(gem.name),
          supports: supportsFor(gem, all.value),
        }
      : undefined;
  });

  /** Onde a build e o guia usam cada gema, pelo nome em inglês. */
  const inUse = computed(() =>
    gemUse(selectedBuild.value?.character, selectedPlan.value),
  );
  const terms = computed(() => searchTerms(query.value));
  const rows = computed(() => {
    const filter = skillFilter.value;
    const allowed = new Set(
      filterGems(filter ? filter.supports : all.value, {
        kind: filter ? null : state.kind,
        attribute: state.attribute,
      }),
    );
    return views.value.filter(
      (view) =>
        allowed.has(view.gem) &&
        (!state.mine || !inUse.value.size || inUse.value.has(view.gem.name)) &&
        matchesSearch(view.haystack, terms.value),
    );
  });
  watch(
    [
      query,
      () => state.kind,
      () => state.attribute,
      () => state.supportsFor,
      () => state.mine,
    ],
    () => (limit.value = PAGE),
  );
  const { sort, sorted, sortBy, ariaSort } = useSort(
    rows,
    {
      name: { value: (value) => value.label },
      tier: { value: (value) => value.gem.tier || undefined, first: "desc" },
    },
    { key: "", direction: "asc" },
  );
  const shown = computed(() => sorted.value.slice(0, limit.value));

  const kindTabs = computed(() =>
    KINDS.map((value) => ({
      value,
      label: t(`reference.gems.kinds.${value ?? "all"}`),
      disabled: Boolean(skillFilter.value) && value !== "support",
    })),
  );
  const attributeTabs = computed(() =>
    ATTRIBUTES.map((value) => ({
      value,
      label: t(`reference.gems.attributes.${value ?? "all"}`),
      dot: value ? ATTRIBUTE_COLOR[value] : undefined,
    })),
  );

  return {
    all,
    error,
    query,
    limit,
    skillFilter,
    inUse,
    rows,
    sort,
    sortBy,
    ariaSort,
    shown,
    kindTabs,
    attributeTabs,
  };
}

type Gems = ReturnType<typeof useGems>;
export type GemRow = Gems["rows"]["value"][number];
export type GemUseMap = Gems["inUse"]["value"];
export type GemSortKey = Parameters<Gems["sortBy"]>[0];
export type GemAriaSort = Gems["ariaSort"];
