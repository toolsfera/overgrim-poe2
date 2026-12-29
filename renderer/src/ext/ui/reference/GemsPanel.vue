<template>
  <ExtWidgetLayout class="ext-theme ext-gems">
    <template #header>
      <ExtBanner
        art="gems"
        :title="t('reference.gems.name')"
        :intro="t('reference.gems.intro')"
      />
      <GameDataStale />
    </template>

    <template v-if="all.length && !error" #toolbar>
      <div class="ext-gems__controls">
        <ExtTabs
          :model-value="skillFilter ? 'support' : state.kind"
          :tabs="kindTabs"
          :label="t('reference.gems.kind')"
          @update:model-value="state.kind = $event"
        />
        <ExtTabs
          v-model="state.attribute"
          :tabs="attributeTabs"
          :label="t('reference.gems.attribute')"
        />
        <GuideSearch v-model="query" guide="gems" :results="rows.length" />
      </div>

      <p v-if="skillFilter" class="ext-gems__for">
        <span>{{
          t("reference.gems.supports_for", [skillFilter.label, rows.length])
        }}</span>
        <button
          type="button"
          class="ext-link"
          @click="state.supportsFor = null"
        >
          {{ t("reference.gems.clear_supports_for") }}
        </button>
      </p>
    </template>

    <p v-if="error" class="ext-gems__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <ExtEmptyState
        v-if="!rows.length"
        scene="gems"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <ExtButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </ExtEmptyState>
      <table v-else class="ext-table ext-table--top ext-gems__table">
        <thead>
          <tr>
            <th :aria-sort="ariaSort('name')">
              <ExtSortHeader
                :sort="sort"
                k="name"
                :label="t('reference.gems.gem')"
                @sort="sortBy"
              />
            </th>
            <th
              :aria-sort="ariaSort('tier')"
              :title="t('reference.gems.cut_hint')"
            >
              <ExtSortHeader
                :sort="sort"
                k="tier"
                :label="t('reference.gems.tier')"
                @sort="sortBy"
              />
            </th>
            <th>{{ t("reference.gems.tags") }}</th>
            <th>
              {{ t("reference.gems.description") }}
            </th>
            <th class="ext-table__num">
              {{ t("crafting.augments.col_price") }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in shown" :key="row.gem.name">
            <th scope="row">
              <span class="ext-gems__name">
                <img
                  v-if="row.icon"
                  :src="row.icon"
                  alt=""
                  class="ext-gems__icon"
                  :class="{ 'ext-gems__icon--generic': row.genericIcon }"
                  :title="
                    row.genericIcon
                      ? t('reference.gems.generic_icon')
                      : undefined
                  "
                  loading="lazy"
                />
                <span v-else class="ext-gems__icon" aria-hidden="true"></span>
                <span>
                  <span
                    class="ext-gems__label"
                    :class="
                      row.attribute && `ext-gems__label--${row.attribute}`
                    "
                    >{{ row.label }}</span
                  >
                  <span
                    v-if="row.label !== row.gem.name"
                    class="ext-gems__en ext-gems__en--block"
                    >{{ row.gem.name }}</span
                  >
                </span>
              </span>
            </th>
            <td class="ext-gems__cut">
              <template v-if="row.gem.tier">
                {{ t("reference.gems.cut_level", [row.gem.tier]) }}
                <span class="ext-gems__en ext-gems__en--block">{{
                  row.groups
                }}</span>
              </template>
              <span
                v-else-if="row.cutAs"
                class="ext-gems__en ext-gems__en--block"
                >{{ t("reference.gems.cut_as", [row.cutAs]) }}</span
              >
              <template v-else>–</template>
            </td>
            <td>
              <span class="ext-gems__kind">{{ row.kind }}</span>
              <span v-if="row.tags" class="ext-gems__tags">{{ row.tags }}</span>
              <span v-if="row.weapons" class="ext-gems__weapons">{{
                t("reference.gems.weapons", [row.weapons])
              }}</span>
            </td>
            <td class="ext-gems__desc" :title="row.description ?? undefined">
              <span class="ext-gems__desc-clamp">{{
                row.description ?? "–"
              }}</span>
            </td>
            <td class="ext-table__num">
              <PriceCell :item="row.gem.name" kind="gem" quiet />
            </td>
          </tr>
        </tbody>
      </table>
      <ExtButton
        v-if="rows.length > limit"
        class="ext-gems__more"
        @click="limit += PAGE"
        :label="t('uniques.show_more', [rows.length - limit])"
      />
    </template>
    <p v-else class="ext-gems__muted">{{ t("reference.loading") }}</p>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef, watch } from "vue";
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
import GameDataStale from "../game-data/GameDataStale.vue";
import { useExtI18n } from "../i18n";
import GuideSearch from "../crafting/GuideSearch.vue";
import { useItemClassName } from "../crafting/item-classes";
import { gemsState as state } from "./gems-store";
import { useGemTagName } from "./gem-tags";
import { useGemCut } from "./gem-cut";
import PriceCell from "../trade/PriceCell.vue";
import {
  ExtTabs,
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtSortHeader,
  ExtWidgetLayout,
} from "../components";
import { useSort } from "../composables/sort";

const PAGE = 120;
const KINDS: (GemKind | null)[] = [null, "skill", "support"];
const ATTRIBUTES: (GemAttribute | null)[] = [null, "str", "dex", "int"];
const ATTRIBUTE_COLOR: Record<GemAttribute, string> = {
  str: "#d9645a",
  dex: "#7cc46a",
  int: "#7f9fe8",
};

/** Guia de gemas: habilidades e suportes, com tags, tier, atributo e descrição. */
export default defineComponent({
  name: "ExtGemsPanel",
  components: {
    ExtWidgetLayout,
    GameDataStale,
    ExtTabs,
    PriceCell,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtSortHeader,
    GuideSearch,
  },
  setup() {
    const { t } = useExtI18n();
    const all = ref<Gem[]>([]);
    const error = ref<string | null>(null);
    const query = toRef(state, "query");
    const limit = ref(PAGE);
    const className = useItemClassName();

    loadGems()
      .then((r) =>
        r.match(
          // Só gemas de verdade: o PoB lista junto habilidades de ascendência.
          (list) => (all.value = list.filter((g) => isKnownGem(g.name))),
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));

    const tagName = useGemTagName();
    const { groups } = useGemCut();

    const views = computed(() =>
      sortGems(all.value, (g) => localGemName(g.name)).map((gem) => {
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
        ? all.value.find((g) => g.name === state.supportsFor && !g.support)
        : undefined;
      return gem
        ? {
            gem,
            label: localGemName(gem.name),
            supports: supportsFor(gem, all.value),
          }
        : undefined;
    });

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
        (v) => allowed.has(v.gem) && matchesSearch(v.haystack, terms.value),
      );
    });
    watch(
      [query, () => state.kind, () => state.attribute, () => state.supportsFor],
      () => (limit.value = PAGE),
    );
    const { sort, sorted, sortBy, ariaSort } = useSort(
      rows,
      {
        name: { value: (v) => v.label },
        tier: { value: (v) => v.gem.tier || undefined, first: "desc" },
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
      t,
      PAGE,
      kindTabs,
      attributeTabs,
      all,
      error,
      state,
      query,
      limit,
      rows,
      sort,
      sortBy,
      ariaSort,
      shown,
      skillFilter,
    };
  },
});
</script>

<style scoped>
.ext-gems {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-gems__title {
  margin: 0;
  font-family: var(--ext-font-display);
  font-size: 1.125rem;
  color: var(--ext-gold);
}
.ext-gems__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gems__error {
  color: var(--ext-verdict-skip);
}
.ext-gems__for {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
}
.ext-gems__controls > :deep(.ext-gsearch) {
  flex: 1 1 20rem;
}
.ext-gems__controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-4);
}
.ext-gems__label {
  color: var(--gem-color, var(--ext-ink));
}
.ext-gems__table tbody th {
  width: 17rem;
}
.ext-gems__cut {
  min-width: 7rem;
}
.ext-gems__name {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
}
.ext-gems__icon {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
  flex: none;
}
/* Sem ícone próprio: a gema bruta, apagada para não passar pelo ícone da gema. */
.ext-gems__icon--generic {
  opacity: 0.55;
  filter: grayscale(0.4);
}
.ext-gems__en {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-gems__en--block {
  display: block;
  margin-left: 0;
}
.ext-gems__kind {
  display: block;
  color: var(--ext-gold);
}
.ext-gems__tags {
  display: block;
}
.ext-gems__weapons {
  display: block;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gems__table td.ext-gems__desc {
  width: 50%;
  color: var(--ext-muted);
}
.ext-gems__desc-clamp {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.ext-gems__more {
  margin-top: var(--ext-space-3);
}
.ext-gems__label--str {
  --gem-color: #d9645a;
}
.ext-gems__label--dex {
  --gem-color: #7cc46a;
}
.ext-gems__label--int {
  --gem-color: #7f9fe8;
}
</style>
