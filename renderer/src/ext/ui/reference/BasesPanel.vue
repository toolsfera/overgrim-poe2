<template>
  <AppView
    class="ext-bases"
    art="bases"
    :title="t('reference.bases.name')"
    :intro="t('reference.bases.intro')"
  >
    <template #notice>
      <GameDataStale />
    </template>

    <template v-if="all.length && !error" #toolbar>
      <GuideSearch v-model="query" guide="bases" :results="rows.length" />
      <ItemClassPicker
        :model-value="state.itemClass"
        :base="piece?.base"
        @update:model-value="pickClass"
        @piece="piece = $event"
      />
      <BaseFilters
        v-model:for-build="state.forBuild"
        v-model:runic="state.runic"
        v-model:community-only="state.communityOnly"
        v-model:editing-filter="state.editingFilter"
        :profiles="profiles"
        :profile-tabs="profileTabs"
        :profile="profile"
        :level="build?.level"
        :wear-hint="wearHint"
        :total="rows.length"
        :runic-count="runicCount"
        :has-community="Boolean(community)"
        :more="state.more"
        @update:profile="state.profile = $event"
        @toggle-more="toggleMore"
      />
    </template>

    <p v-if="error" class="ext-bases__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <p
        v-if="community && (state.communityOnly || state.editingFilter)"
        class="ext-bases__muted"
      >
        {{
          t("reference.bases.crafting.community_note", {
            level: community.itemLevel,
          })
        }}
        <a
          class="ext-link"
          :href="community.source.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ community.source.name }} {{ community.source.version }}
        </a>
      </p>
      <p v-else-if="communityError" class="ext-bases__muted">
        {{ t("reference.bases.crafting.community_error") }}
      </p>
      <CraftingBaseFilter
        v-if="state.editingFilter"
        :selected="selectedBases"
        :item-level="filterLevel"
        :can-add-suggested="suggestedBases.length > 0"
        :context="filterContext"
        :subject="classLabel"
        @update:item-level="setFilterLevel"
        @add-suggested="addSuggested"
        @clear="setFilterBases([])"
        @remove="toggleFilterBase"
      />

      <BaseCompare v-if="mine" :comparison="mine" />

      <AppEmptyState
        v-if="!rows.length"
        scene="craft"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </AppEmptyState>
      <AppCatalogLayout v-else v-model:open="open">
        <BaseTable
          :rows="rows"
          :headers="headers"
          :columns="columns"
          :has-diff="hasDiff"
          :show-implicit="showImplicit"
          :sort-key="state.sort"
          :direction="state.direction"
          :detail-name="detail?.base.name"
          :selecting="state.editingFilter"
          :selected="selectedSet"
          :show-priority="state.communityOnly || state.editingFilter"
          @sort="sortBy"
          @pick="pick"
          @toggle="toggleFilterBase"
        />
        <template v-if="detail" #sheet>
          <BaseSheet :detail="detail" @mods="openMods" />
        </template>
      </AppCatalogLayout>
    </template>
    <p v-else class="ext-bases__muted">{{ t("reference.loading") }}</p>
  </AppView>
</template>

<script lang="ts">
import { defineComponent, ref, toRef } from "vue";
import { loadCommunityCraftingBases } from "../../adapters/ext-data/load-crafting-data";
import GameDataStale from "../game-data/GameDataStale.vue";
import { useExtI18n } from "../i18n";
import GuideSearch from "../crafting/GuideSearch.vue";
import { showBaseInModsByBase } from "../crafting/mods-by-base-store";
import { useOpenWidget } from "../composables/use-open-widget";
import { basesState as state } from "./bases-store";
import type { CommunityCraftingBases } from "../../core/reference/crafting-bases";
import CraftingBaseFilter from "./CraftingBaseFilter.vue";
import {
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppView,
} from "../components";
import ItemClassPicker from "./ItemClassPicker.vue";
import { useBases } from "./use-worn-bases";
import BaseCompare from "./bases-panel/BaseCompare.vue";
import BaseFilters from "./bases-panel/BaseFilters.vue";
import BaseSheet from "./bases-panel/BaseSheet.vue";
import BaseTable from "./bases-panel/BaseTable.vue";
import { useBaseComparison } from "./bases-panel/use-base-comparison";
import { useBaseFilters } from "./bases-panel/use-base-filters";
import { useBaseFormat } from "./bases-panel/use-base-format";
import { useBaseRows } from "./bases-panel/use-base-rows";
import { useFilterDraft } from "./bases-panel/use-filter-draft";

/** Guia de bases: tabela por classe de item, ordenável, no idioma do jogo. */
export default defineComponent({
  name: "ExtBasesPanel",
  components: {
    AppView,
    GameDataStale,
    CraftingBaseFilter,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    GuideSearch,
    ItemClassPicker,
    BaseCompare,
    BaseFilters,
    BaseSheet,
    BaseTable,
  },
  setup() {
    const { t } = useExtI18n();
    const { bases: all, error } = useBases();
    const community = ref<CommunityCraftingBases>();
    const communityError = ref(false);
    const query = toRef(state, "query");
    const openWidget = useOpenWidget();

    loadCommunityCraftingBases().then((result) =>
      result.match(
        (catalog) => (community.value = catalog),
        () => (communityError.value = true),
      ),
    );

    const format = useBaseFormat();
    const comparison = useBaseComparison(all, format.format);
    const filters = useBaseFilters(all, community, comparison);
    const table = useBaseRows({
      shown: filters.shown,
      query,
      community,
      comparison,
      format,
    });
    const draft = useFilterDraft(all, community, table.rows);

    function openMods(base: string) {
      showBaseInModsByBase(base);
      openWidget?.("ext-mods-by-base");
    }

    return {
      t,
      all,
      error,
      state,
      query,
      community,
      communityError,
      openMods,
      build: comparison.build,
      piece: comparison.piece,
      mine: comparison.mine,
      ...filters,
      ...table,
      ...draft,
    };
  },
});
</script>

<style scoped>
.ext-bases {
  font-size: 0.875rem;
}
.ext-bases__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bases__error {
  color: var(--ext-verdict-skip);
}
</style>
