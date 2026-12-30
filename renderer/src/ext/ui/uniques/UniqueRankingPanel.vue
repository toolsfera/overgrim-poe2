<template>
  <AppView
    class="ext-ur"
    art="unique-ranking"
    :title="t('uniques.name')"
    :intro="t('uniques.intro')"
  >
    <template v-if="ranking && snapshot" #toolbar>
      <UniqueFilters
        v-model:view="view"
        v-model:tier="tier"
        v-model:query="query"
        :ranked="ranking.ranked"
        :category="category"
        :count="filtered.length"
        @update:category="$emit('update:category', $event)"
      />
    </template>

    <p v-if="error" class="ext-ur__error">
      {{ t("uniques.load_error", [error]) }}
    </p>
    <p v-else-if="slow" class="ext-ur__muted">{{ t("uniques.loading") }}</p>

    <template v-if="ranking && snapshot">
      <p v-if="!usesLive && otherLeague" class="ext-ur__warn">
        {{ t("uniques.other_league", { league: snapshot.league }) }}
      </p>

      <p v-if="view === 'build'" class="ext-ur__muted">
        {{ t("uniques.view_hint.build") }}
      </p>

      <AppCatalogLayout v-if="rows.length" v-model:open="open">
        <UniqueTable
          :rows="rows"
          :sort="sort"
          :header-sort="ariaSort"
          :row-attrs="rowAttrs"
          @sort="sortBy"
        />
        <AppButton
          v-if="filtered.length > limit"
          class="ext-ur__more"
          :label="t('uniques.show_more', [filtered.length - limit])"
          @click="limit += PAGE"
        />
        <template v-if="current" #sheet>
          <UniqueDetail :key="current.name" :row="current" />
        </template>
      </AppCatalogLayout>
      <NeedsBuild v-else-if="noBuild" gain="uniques" />
      <AppEmptyState
        v-else
        scene="uniques"
        :headline="t('empty_state.uniques_headline')"
        :title="t('uniques.empty')"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          v-if="query.trim()"
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </AppEmptyState>

      <p class="ext-ur__muted">{{ sourceText }}</p>
      <AppCollapsible
        v-if="unpriced.length"
        class="ext-ur__unpriced"
        :label="t('uniques.unpriced', unpriced.length)"
      >
        <p class="ext-ur__muted">{{ t("uniques.unpriced_hint") }}</p>
        <p class="ext-ur__unpriced-list">{{ unpriced.join(", ") }}</p>
      </AppCollapsible>
    </template>
  </AppView>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  ref,
  watch,
  type PropType,
  toRef,
} from "vue";
import { guideQueries } from "../crafting/guide-query-store";
import { DateTime } from "luxon";
import { useLeagues } from "../../adapters/ee2/leagues";
import { useSlowFlag } from "../composables/use-slow-flag";
import { useExtI18n } from "../i18n";
import { useUniqueRanking } from "./use-unique-ranking";
import UniqueDetail from "./UniqueDetail.vue";
import UniqueTable from "./UniqueTable.vue";
import UniqueFilters from "./UniqueFilters.vue";
import { useUniqueMods } from "./use-unique-mods";
import { useUniqueRows, type UniqueView } from "./use-unique-rows";
import { selectedBuild } from "../build-checker/selected-build";
import NeedsBuild from "../missing/NeedsBuild.vue";
import {
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppCollapsible,
  AppView,
} from "../components";
import { useCatalog } from "../composables/use-catalog";

const PAGE = 100;

/**
 * Ranking de todos os únicos pelo mercado: preço com desconto por pouca liquidez,
 * tier, anúncios e tendência de 7 dias. Os nomes saem no idioma do jogo.
 * Refaz a conta (com os preços ao vivo do momento) sempre que `active` liga.
 */
export default defineComponent({
  name: "ExtUniqueRankingPanel",
  components: {
    NeedsBuild,
    AppView,
    AppCollapsible,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    UniqueDetail,
    UniqueTable,
    UniqueFilters,
  },
  props: {
    active: { type: Boolean, default: true },
    category: {
      type: String as PropType<string | null>,
      default: null,
    },
  },
  emits: ["update:category"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const { snapshot, ranking, catalog, error, usesLive, refresh, localName } =
      useUniqueRanking();

    const busy = ref(false);
    const slow = useSlowFlag(busy);
    const query = toRef(guideQueries, "ranking");
    const limit = ref(PAGE);

    const { uniqueMods, modsOf } = useUniqueMods();

    const view = ref<UniqueView>("all");
    const tier = ref<string | null>(null);

    watch(
      () => props.active,
      (active) => {
        if (!active) {
          return;
        }

        busy.value = true;
        refresh()
          .catch((failure: unknown) => (error.value = String(failure)))
          .finally(() => (busy.value = false));
      },
      { immediate: true },
    );
    watch([query, view, tier, () => props.category], () => {
      limit.value = PAGE;
    });
    watch(
      () => guideQueries.rankingReset,
      () => {
        emit("update:category", null);
        view.value = "all";
        tier.value = null;
      },
    );

    const otherLeague = computed(() => {
      const selected = useLeagues().selectedId.value;
      return (
        snapshot.value !== null &&
        selected !== undefined &&
        selected !== snapshot.value.league
      );
    });

    const sourceText = computed(() => {
      if (!snapshot.value) {
        return "";
      }

      const when =
        DateTime.fromISO(snapshot.value.fetchedAt).toRelative() ??
        snapshot.value.fetchedAt;
      const base = t("uniques.source", {
        league: snapshot.value.league,
        when,
      });
      return usesLive.value
        ? `${base} ${t("uniques.source_live", { when })}`
        : base;
    });

    const { filtered, sort, sortBy, ariaSort, rows, unpriced } = useUniqueRows({
      snapshot,
      ranking,
      catalog,
      localName,
      uniqueMods,
      modsOf,
      view,
      tier,
      query,
      category: () => props.category,
      limit,
    });

    const { current, open, rowAttrs } = useCatalog(rows, (row) => row.name);
    return {
      t,
      PAGE,
      snapshot,
      ranking,
      error,
      usesLive,
      otherLeague,
      slow,
      query,
      limit,
      sourceText,
      view,
      tier,
      current,
      open,
      rowAttrs,
      noBuild: computed(() => view.value === "build" && !selectedBuild.value),
      filtered,
      sort,
      sortBy,
      ariaSort,
      rows,
      unpriced,
    };
  },
});
</script>

<style scoped>
.ext-ur__muted {
  margin: var(--ext-space-2) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-ur__warn {
  margin: var(--ext-space-1) 0;
  color: var(--ext-verdict-caution);
  font-size: 0.8125rem;
}
.ext-ur__error {
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-ur__more {
  justify-self: center;
}
.ext-ur__unpriced {
  font-size: 0.875rem;
}
.ext-ur__unpriced-list {
  margin: var(--ext-space-1) 0 0;
  line-height: 1.5;
}
</style>
